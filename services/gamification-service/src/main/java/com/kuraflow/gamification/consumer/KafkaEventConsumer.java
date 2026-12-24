package com.kuraflow.gamification.consumer;

import com.kuraflow.gamification.entity.QuestType;
import com.kuraflow.gamification.service.ActivityHistoryService;
import com.kuraflow.gamification.service.BadgeFacts;
import com.kuraflow.gamification.service.DailyQuestService;
import com.kuraflow.gamification.service.StreakService;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.annotation.RetryableTopic;
import org.springframework.kafka.retrytopic.TopicSuffixingStrategy;
import org.springframework.retry.annotation.Backoff;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaEventConsumer {

    private final StreakService streakService;
    private final ActivityHistoryService activityHistoryService;
    private final DailyQuestService dailyQuestService;

    @RetryableTopic(
            attempts = "4",
            backoff = @Backoff(delay = 1000, multiplier = 2.0),
            topicSuffixingStrategy = TopicSuffixingStrategy.SUFFIX_WITH_INDEX_VALUE,
            dltStrategy = org.springframework.kafka.retrytopic.DltStrategy.FAIL_ON_ERROR
    )
    @KafkaListener(topics = "${app.kafka.topics.lesson-completed}", groupId = "gamification-group")
    public void handleLessonCompleted(LessonCompletedEvent event) {
        log.info("Received lesson completed event: user={}, lesson={}, score={}", 
                event.getUserId(), event.getLessonId(), event.getScore());
        
        int xpEarned = event.getXpAwarded();
        streakService.processActivity(event.getUserId(), event.getTimestamp(), xpEarned,
                event.isFirstCompletion(), event.isFirstPerfectScore(), BadgeFacts.of(event));
        activityHistoryService.recordActivity(event.getUserId(), "LESSON_COMPLETED",
                event.isFirstCompletion() ? "Completed lesson" : "Practiced a lesson again", xpEarned, event.getTimestamp() != null ? event.getTimestamp() : Instant.now());

        try {
            dailyQuestService.recordProgress(event.getUserId(), QuestType.LESSON_COUNT, 1);
            dailyQuestService.recordProgress(event.getUserId(), QuestType.XP_EARNED, xpEarned);
            if (event.getScore() >= 100.0) {
                dailyQuestService.recordProgress(event.getUserId(), QuestType.PERFECT_SCORE, 1);
            }
        } catch (Exception e) {
            log.error("Failed to update daily quests for user {}", event.getUserId(), e);
        }
    }

    @RetryableTopic(
            attempts = "4",
            backoff = @Backoff(delay = 1000, multiplier = 2.0),
            topicSuffixingStrategy = TopicSuffixingStrategy.SUFFIX_WITH_INDEX_VALUE,
            dltStrategy = org.springframework.kafka.retrytopic.DltStrategy.FAIL_ON_ERROR
    )
    @KafkaListener(topics = "${app.kafka.topics.review-completed}", groupId = "gamification-group")
    public void handleReviewCompleted(ReviewCompletedEvent event) {
        log.info("Received review completed event: user={}, card={}, quality={}", 
                event.getUserId(), event.getCardId(), event.getQuality());
        
        int xpEarned = event.getXpAwarded();
        streakService.processActivity(event.getUserId(), event.getTimestamp(), xpEarned, false, false, BadgeFacts.of(event));
        activityHistoryService.recordActivity(event.getUserId(), "REVIEW_COMPLETED",
                xpEarned > 0 ? "Reviewed a flashcard" : "Practised a flashcard early", xpEarned, event.getTimestamp() != null ? event.getTimestamp() : Instant.now());

        if (xpEarned == 0) {
            return;
        }
        try {
            dailyQuestService.recordProgress(event.getUserId(), QuestType.REVIEW_COUNT, 1);
            dailyQuestService.recordProgress(event.getUserId(), QuestType.XP_EARNED, xpEarned);
        } catch (Exception e) {
            log.error("Failed to update daily quests for user {}", event.getUserId(), e);
        }
    }

    @RetryableTopic(
            attempts = "4",
            backoff = @Backoff(delay = 1000, multiplier = 2.0),
            topicSuffixingStrategy = TopicSuffixingStrategy.SUFFIX_WITH_INDEX_VALUE,
            dltStrategy = org.springframework.kafka.retrytopic.DltStrategy.FAIL_ON_ERROR
    )
    @KafkaListener(topics = "${app.kafka.topics.practice-completed}", groupId = "gamification-group")
    public void handlePracticeCompleted(PracticeCompletedEvent event) {
        log.info("Received practice completed event: user={}", event.getUserId());
        streakService.processActivity(event.getUserId(), event.getTimestamp(), 0, false, false, BadgeFacts.NONE);
        activityHistoryService.recordActivity(event.getUserId(), "PRACTICE_COMPLETED", "Did a practice quiz", 0, event.getTimestamp());
    }
}
