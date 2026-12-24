package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.shared.event.StreakUpdatedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class StreakService {

    private final UserStreakRepository userStreakRepository;
    private final BadgeService badgeService;
    private final LeaderboardService leaderboardService;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.kafka.topics.streak-updated:streak.updated}")
    private String streakUpdatedTopic;

    private ZoneId getUserZoneId(UUID userId) {
        return ZoneId.of("UTC");
    }

    @Transactional
    public void processActivity(UUID userId, Instant activityTimestamp, int xpEarned,
                                boolean newLessonCompleted, boolean newPerfectScore) {
        UserStreak streak = userStreakRepository.lockFor(userId);

        streak.setTotalXp(streak.getTotalXp() + xpEarned);
        
        if (newLessonCompleted) {
            streak.setTotalLessonsCompleted(streak.getTotalLessonsCompleted() + 1);
        }
        if (newPerfectScore) {
            streak.setTotalPerfectScores(streak.getTotalPerfectScores() + 1);
        }

        ZoneId userZone = getUserZoneId(userId);
        LocalDate activityDate = activityTimestamp.atZone(userZone).toLocalDate();
        boolean isNewRecord = false;
        boolean streakChanged = false;

        if (streak.getLastActivity() == null) {
            streak.setCurrentStreak(1);
            streak.setLongestStreak(1);
            streak.setLastActivity(activityDate);
            streakChanged = true;
            isNewRecord = true;
        } else {
            LocalDate lastActivityDate = streak.getLastActivity();
            
            if (activityDate.isEqual(lastActivityDate)) {
                log.debug("User {} already active today", userId);
            } else if (activityDate.isEqual(lastActivityDate.plusDays(1))) {
                streak.setCurrentStreak(streak.getCurrentStreak() + 1);
                streakChanged = true;
                if (streak.getCurrentStreak() > streak.getLongestStreak()) {
                    streak.setLongestStreak(streak.getCurrentStreak());
                    isNewRecord = true;
                }
                streak.setLastActivity(activityDate);
            } else if (activityDate.isAfter(lastActivityDate.plusDays(1))) {
                long daysMissed = daysMissed(lastActivityDate, activityDate);

                if (streak.getStreakFreezes() >= daysMissed) {
                    log.info("Streak rescued by {} freezes for user {}", daysMissed, userId);
                    streak.setStreakFreezes((int) (streak.getStreakFreezes() - daysMissed));
                    streak.setCurrentStreak(streak.getCurrentStreak() + 1);
                    streakChanged = true;
                    if (streak.getCurrentStreak() > streak.getLongestStreak()) {
                        streak.setLongestStreak(streak.getCurrentStreak());
                        isNewRecord = true;
                    }
                } else {
                    log.info("Streak reset for user {}", userId);
                    streak.setCurrentStreak(1);
                    streakChanged = true;
                }
                streak.setLastActivity(activityDate);
            } else {
                log.debug("Activity date {} is before last activity {}, ignoring for streak", activityDate, lastActivityDate);
            }
        }

        userStreakRepository.save(streak);
        log.info("Updated streak for user {}: current={}, totalXp={}", userId, streak.getCurrentStreak(), streak.getTotalXp());
        
        if (streakChanged) {
            try {
                StreakUpdatedEvent event = StreakUpdatedEvent.builder()
                        .userId(userId)
                        .currentStreak(streak.getCurrentStreak())
                        .isNewRecord(isNewRecord)
                        .timestamp(System.currentTimeMillis())
                        .build();
                kafkaTemplate.send(streakUpdatedTopic, userId.toString(), event);
                log.info("Published StreakUpdatedEvent for user: {}", userId);
            } catch (Exception e) {
                log.error("Failed to publish StreakUpdatedEvent for user: {}", userId, e);
            }
        }

        leaderboardService.addXp(userId, xpEarned);
        
        String eventType = newLessonCompleted ? "LESSON_COMPLETED" : "ACTIVITY";
        badgeService.evaluateBadges(userId, eventType, java.util.Map.of());
    }

    /** XP that is not for studying, so the streak stays the same. Returns the new total. */
    @Transactional
    public int addBonusXp(UUID userId, int xp) {
        UserStreak streak = userStreakRepository.lockFor(userId);
        streak.setTotalXp(streak.getTotalXp() + xp);
        userStreakRepository.save(streak);
        leaderboardService.addXp(userId, xp);
        badgeService.evaluateBadges(userId, "BONUS_XP", java.util.Map.of());
        return streak.getTotalXp();
    }

    @Transactional(readOnly = true)
    public UserStreak getUserStreakEntity(UUID userId) {
        return userStreakRepository.findByUserId(userId)
                .orElse(UserStreak.builder()
                        .userId(userId)
                        .currentStreak(0)
                        .longestStreak(0)
                        .streakFreezes(0)
                        .totalXp(0)
                        .totalLessonsCompleted(0)
                        .totalPerfectScores(0)
                        .build());
    }

    public com.kuraflow.gamification.dto.UserStreakDto getUserStreak(UUID userId) {
        return convertToDto(getUserStreakEntity(userId));
    }

    @Transactional
    public void purchaseFreeze(UUID userId) {
        UserStreak streak = userStreakRepository.lockFor(userId);
        int cost = 100;
        
        if (streak.getTotalXp() < cost) {
            throw new IllegalStateException("Not enough XP to purchase a streak freeze. Need " + cost + " XP.");
        }
        
        streak.setTotalXp(streak.getTotalXp() - cost);
        streak.setStreakFreezes(streak.getStreakFreezes() + 1);
        userStreakRepository.save(streak);
        log.info("User {} purchased a streak freeze for {} XP", userId, cost);
    }

    @Transactional
    public void cleanupExpiredStreaks() {
        LocalDate today = LocalDate.now(ZoneId.of("UTC"));

        userStreakRepository.findByCurrentStreakGreaterThanAndLastActivityBefore(0, today.minusDays(1)).stream()
                .filter(streak -> streak.getStreakFreezes() < daysMissed(streak.getLastActivity(), today))
                .forEach(streak -> {
                    log.info("Resetting streak for user {} (last active: {})", streak.getUserId(), streak.getLastActivity());
                    streak.setCurrentStreak(0);
                    userStreakRepository.save(streak);
                });
    }

    private static long daysMissed(LocalDate lastActivity, LocalDate day) {
        return ChronoUnit.DAYS.between(lastActivity, day) - 1;
    }

    private com.kuraflow.gamification.dto.UserStreakDto convertToDto(UserStreak streak) {
        return com.kuraflow.gamification.dto.UserStreakDto.builder()
                .userId(streak.getUserId())
                .currentStreak(streak.getCurrentStreak())
                .longestStreak(streak.getLongestStreak())
                .lastActivity(streak.getLastActivity())
                .streakFreezes(streak.getStreakFreezes())
                .totalXp(streak.getTotalXp())
                .build();
    }
}
