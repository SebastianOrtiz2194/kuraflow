package com.kuraflow.gamification.consumer;

import com.kuraflow.gamification.entity.QuestType;
import com.kuraflow.gamification.service.ActivityHistoryService;
import com.kuraflow.gamification.service.BadgeFacts;
import com.kuraflow.gamification.service.DailyQuestService;
import com.kuraflow.gamification.service.StreakService;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class KafkaEventConsumerTest {

    private final UUID userId = UUID.randomUUID();
    private final Instant now = Instant.now();

    @Mock
    private StreakService streakService;
    @Mock
    private ActivityHistoryService activityHistoryService;
    @Mock
    private DailyQuestService dailyQuestService;
    @InjectMocks
    private KafkaEventConsumer consumer;

    @Test
    @DisplayName("Awards the XP the event carries, not a figure worked out from the score")
    void awardsTheXpInTheEvent() {
        consumer.handleLessonCompleted(lesson(100.0, 15, true, true));

        verify(streakService).processActivity(userId, now, 15, true, true, new BadgeFacts(true, false, 200, 0));
        verify(activityHistoryService).recordActivity(userId, "LESSON_COMPLETED", "Completed lesson", 15, now);
        verify(dailyQuestService).recordProgress(userId, QuestType.XP_EARNED, 15);
    }

    @Test
    @DisplayName("A repeated lesson counts as activity but earns nothing")
    void repeatedLessonEarnsNothing() {
        consumer.handleLessonCompleted(lesson(100.0, 0, false, false));

        verify(streakService).processActivity(userId, now, 0, false, false, new BadgeFacts(true, false, null, 0));
        verify(activityHistoryService).recordActivity(userId, "LESSON_COMPLETED", "Practiced a lesson again", 0, now);
        verify(dailyQuestService).recordProgress(userId, QuestType.LESSON_COUNT, 1);
    }

    @Test
    @DisplayName("Awards the XP the review carries and counts it for the review quest")
    void awardsTheXpInTheReview() {
        consumer.handleReviewCompleted(review(5));

        verify(streakService).processActivity(userId, now, 5, false, false, BadgeFacts.NONE);
        verify(activityHistoryService).recordActivity(userId, "REVIEW_COMPLETED", "Reviewed a flashcard", 5, now);
        verify(dailyQuestService).recordProgress(userId, QuestType.REVIEW_COUNT, 1);
        verify(dailyQuestService).recordProgress(userId, QuestType.XP_EARNED, 5);
    }

    @Test
    @DisplayName("Practising a card before it is due keeps the streak but earns nothing")
    void earlyReviewEarnsNothing() {
        consumer.handleReviewCompleted(review(0));

        verify(streakService).processActivity(userId, now, 0, false, false, BadgeFacts.NONE);
        verify(activityHistoryService).recordActivity(userId, "REVIEW_COMPLETED", "Practised a flashcard early", 0, now);
        verifyNoInteractions(dailyQuestService);
    }

    @Test
    @DisplayName("A practice quiz is a day of study, but earns nothing")
    void practiceKeepsTheStreak() {
        consumer.handlePracticeCompleted(PracticeCompletedEvent.builder().userId(userId).timestamp(now).build());

        verify(streakService).processActivity(userId, now, 0, false, false, BadgeFacts.NONE);
        verify(activityHistoryService).recordActivity(userId, "PRACTICE_COMPLETED", "Did a practice quiz", 0, now);
        verifyNoInteractions(dailyQuestService);
    }

    private ReviewCompletedEvent review(int xpAwarded) {
        return ReviewCompletedEvent.builder()
                .userId(userId)
                .cardId(UUID.randomUUID())
                .quality(4)
                .xpAwarded(xpAwarded)
                .timestamp(now)
                .build();
    }

    private LessonCompletedEvent lesson(double score, int xpAwarded, boolean firstCompletion, boolean firstPerfectScore) {
        return LessonCompletedEvent.builder()
                .userId(userId)
                .lessonId(UUID.randomUUID())
                .score(score)
                .xpAwarded(xpAwarded)
                .firstCompletion(firstCompletion)
                .firstPerfectScore(firstPerfectScore)
                .moduleComplete(true)
                .seconds(200)
                .timestamp(now)
                .build();
    }
}
