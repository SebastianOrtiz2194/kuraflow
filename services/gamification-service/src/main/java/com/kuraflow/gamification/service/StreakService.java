package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.UserStreakDto;
import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.UserStreakRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class StreakService {

    public static final int FREEZE_PRICE = 100;

    private final UserStreakRepository userStreakRepository;
    private final BadgeService badgeService;
    private final XpService xpService;
    private final PeopleService peopleService;

    /** Counts one thing that a learner did. Returns false, and changes nothing, when it already counted. */
    @Transactional
    public boolean processActivity(UUID userId, XpReason reason, String source, int xpEarned, Instant activityTimestamp,
                                   boolean newLessonCompleted, boolean newPerfectScore, BadgeFacts badgeFacts) {
        UserStreak streak = userStreakRepository.lockFor(userId);
        if (!xpService.add(streak, xpEarned, reason, source, activityTimestamp)) {
            log.info("Already counted for user {}: {} {}", userId, reason, source);
            return false;
        }

        if (newLessonCompleted) {
            streak.setTotalLessonsCompleted(streak.getTotalLessonsCompleted() + 1);
        }
        if (newPerfectScore) {
            streak.setTotalPerfectScores(streak.getTotalPerfectScores() + 1);
        }

        LocalDate activityDate = activityTimestamp.atZone(peopleService.zoneOf(userId)).toLocalDate();

        if (streak.getLastActivity() == null) {
            streak.setCurrentStreak(1);
            streak.setLongestStreak(1);
            streak.setLastActivity(activityDate);
        } else {
            LocalDate lastActivityDate = streak.getLastActivity();
            
            if (activityDate.isEqual(lastActivityDate)) {
                log.debug("User {} already active today", userId);
            } else if (activityDate.isEqual(lastActivityDate.plusDays(1))) {
                streak.setCurrentStreak(streak.getCurrentStreak() + 1);
                if (streak.getCurrentStreak() > streak.getLongestStreak()) {
                    streak.setLongestStreak(streak.getCurrentStreak());
                }
                streak.setLastActivity(activityDate);
            } else if (activityDate.isAfter(lastActivityDate.plusDays(1))) {
                long daysMissed = daysMissed(lastActivityDate, activityDate);

                // A streak that ended already can't be saved, so its freezes stay for the next one.
                if (streak.getCurrentStreak() > 0 && streak.getStreakFreezes() >= daysMissed) {
                    log.info("Streak rescued by {} freezes for user {}", daysMissed, userId);
                    streak.setStreakFreezes((int) (streak.getStreakFreezes() - daysMissed));
                    streak.setCurrentStreak(streak.getCurrentStreak() + 1);
                    if (streak.getCurrentStreak() > streak.getLongestStreak()) {
                        streak.setLongestStreak(streak.getCurrentStreak());
                    }
                } else {
                    log.info("Streak reset for user {}", userId);
                    streak.setCurrentStreak(1);
                }
                streak.setLastActivity(activityDate);
            } else {
                log.debug("Activity date {} is before last activity {}, ignoring for streak", activityDate, lastActivityDate);
            }
        }

        userStreakRepository.save(streak);
        log.info("Updated streak for user {}: current={}, totalXp={}", userId, streak.getCurrentStreak(), streak.getTotalXp());
        
        badgeService.evaluateBadges(userId, badgeFacts);
        return true;
    }

    /** XP that is not for studying, so the streak stays the same. Returns the new total. */
    @Transactional
    public int addBonusXp(UUID userId, int xp, XpReason reason, String source) {
        UserStreak streak = userStreakRepository.lockFor(userId);
        xpService.add(streak, xp, reason, source, Instant.now());
        userStreakRepository.save(streak);
        badgeService.evaluateBadges(userId, BadgeFacts.NONE);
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

    public UserStreakDto getUserStreak(UUID userId) {
        return convertToDto(getUserStreakEntity(userId));
    }

    /** The price leaves the total, and the all-time leaderboard with it. The weekly one counts what was earned. */
    @Transactional
    public UserStreakDto purchaseFreeze(UUID userId) {
        UserStreak streak = userStreakRepository.lockFor(userId);
        if (streak.getTotalXp() < FREEZE_PRICE) {
            throw new IllegalStateException("Not enough XP for a streak freeze. It costs " + FREEZE_PRICE + " XP.");
        }

        xpService.add(streak, -FREEZE_PRICE, XpReason.FREEZE, UUID.randomUUID().toString(), Instant.now());
        streak.setStreakFreezes(streak.getStreakFreezes() + 1);
        userStreakRepository.save(streak);
        log.info("User {} bought a streak freeze for {} XP", userId, FREEZE_PRICE);
        return convertToDto(streak);
    }

    @Transactional
    public void cleanupExpiredStreaks() {
        int ended = userStreakRepository.endStreaksWithoutFreezes(Instant.now());
        log.info("Ended {} streaks", ended);
    }

    private static long daysMissed(LocalDate lastActivity, LocalDate day) {
        return ChronoUnit.DAYS.between(lastActivity, day) - 1;
    }

    private UserStreakDto convertToDto(UserStreak streak) {
        return UserStreakDto.builder()
                .userId(streak.getUserId())
                .currentStreak(streak.getCurrentStreak())
                .longestStreak(streak.getLongestStreak())
                .lastActivity(streak.getLastActivity())
                .streakFreezes(streak.getStreakFreezes())
                .totalXp(streak.getTotalXp())
                .build();
    }
}
