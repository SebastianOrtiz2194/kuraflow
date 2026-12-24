package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.Badge;
import com.kuraflow.gamification.entity.UserBadge;
import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.repository.BadgeRepository;
import com.kuraflow.gamification.repository.UserBadgeRepository;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.shared.event.BadgeEarnedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class BadgeService {

    private final BadgeRepository badgeRepository;
    private final UserBadgeRepository userBadgeRepository;
    private final UserStreakRepository userStreakRepository;
    private final LeaderboardService leaderboardService;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    @Value("${app.kafka.topics.badge-earned:badge.earned}")
    private String badgeEarnedTopic;

    @Transactional
    public void evaluateBadges(UUID userId, BadgeFacts facts) {
        UserStreak streak = userStreakRepository.findByUserId(userId).orElse(null);
        if (streak == null) {
            log.warn("No streak record found for user {}, skipping badge evaluation", userId);
            return;
        }

        Set<UUID> earned = userBadgeRepository.findBadgeIdsByUserId(userId);
        for (Badge badge : badgeRepository.findAll()) {
            if (!earned.contains(badge.getId()) && isEligible(badge.getCriteria(), streak, facts)) {
                awardBadge(userId, badge, streak);
            }
        }
    }

    private static boolean isEligible(Map<String, Object> criteria, UserStreak streak, BadgeFacts facts) {
        int threshold = ((Number) criteria.get("threshold")).intValue();
        String kind = criteria.containsKey("subtype") ? criteria.get("type") + "/" + criteria.get("subtype") : (String) criteria.get("type");

        return switch (kind) {
            case "streak" -> streak.getCurrentStreak() >= threshold;
            case "xp" -> streak.getTotalXp() >= threshold;
            case "completion" -> streak.getTotalLessonsCompleted() >= threshold;
            case "completion/module" -> facts.moduleComplete();
            case "completion/level" -> facts.levelComplete();
            case "mastery/perfect_score" -> streak.getTotalPerfectScores() >= threshold;
            case "mastery/speed" -> facts.quickSeconds() != null && facts.quickSeconds() < threshold * 60;
            case "mastery/srs" -> facts.knownCards() >= threshold;
            default -> throw new IllegalStateException("Nobody knows how to earn a badge of the kind " + kind);
        };
    }

    private void awardBadge(UUID userId, Badge badge, UserStreak streak) {
        log.info("Awarding badge {} to user {}", badge.getCode(), userId);
        UserBadge userBadge = UserBadge.builder()
                .userId(userId)
                .badge(badge)
                .build();
        userBadgeRepository.save(userBadge);

        if (badge.getXpReward() > 0) {
            streak.setTotalXp(streak.getTotalXp() + badge.getXpReward());
            userStreakRepository.save(streak);

            leaderboardService.syncTotalXp(userId, streak.getTotalXp());
            
            log.info("Awarded {} bonus XP to user {} for badge {}", badge.getXpReward(), userId, badge.getCode());
        }

        try {
            BadgeEarnedEvent event = BadgeEarnedEvent.builder()
                    .userId(userId)
                    .badgeCode(badge.getCode())
                    .badgeName(badge.getName())
                    .badgeDescription(badge.getDescription())
                    .timestamp(System.currentTimeMillis())
                    .build();
            kafkaTemplate.send(badgeEarnedTopic, userId.toString(), event);
            log.info("Published BadgeEarnedEvent for user: {}, badge: {}", userId, badge.getCode());
        } catch (Exception e) {
            log.error("Failed to publish BadgeEarnedEvent for user: {}", userId, e);
        }
    }
}
