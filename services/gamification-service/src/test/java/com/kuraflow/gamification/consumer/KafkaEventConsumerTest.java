package com.kuraflow.gamification.consumer;

import com.kuraflow.gamification.service.ActivityHistoryService;
import com.kuraflow.gamification.service.DailyQuestService;
import com.kuraflow.gamification.service.StreakService;
import com.kuraflow.shared.events.LessonCompletedEvent;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.Mockito.verify;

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

        verify(streakService).processActivity(userId, now, 15, true, true);
        verify(activityHistoryService).recordActivity(userId, "LESSON_COMPLETED", "Completed lesson", 15, now);
        verify(dailyQuestService).recordProgress(userId, "XP_EARNED", 15);
    }

    @Test
    @DisplayName("A repeated lesson counts as activity but earns nothing")
    void repeatedLessonEarnsNothing() {
        consumer.handleLessonCompleted(lesson(100.0, 0, false, false));

        verify(streakService).processActivity(userId, now, 0, false, false);
        verify(activityHistoryService).recordActivity(userId, "LESSON_COMPLETED", "Practiced a lesson again", 0, now);
        verify(dailyQuestService).recordProgress(userId, "LESSON_COUNT", 1);
    }

    private LessonCompletedEvent lesson(double score, int xpAwarded, boolean firstCompletion, boolean firstPerfectScore) {
        return LessonCompletedEvent.builder()
                .userId(userId)
                .lessonId(UUID.randomUUID())
                .score(score)
                .xpAwarded(xpAwarded)
                .firstCompletion(firstCompletion)
                .firstPerfectScore(firstPerfectScore)
                .timestamp(now)
                .build();
    }
}
