package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.QuestType;
import com.kuraflow.gamification.entity.XpReason;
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
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StudyEventHandlerTest {

    private final UUID userId = UUID.randomUUID();
    private final UUID lessonId = UUID.randomUUID();
    private final Instant now = Instant.now();
    private final String lessonAndTime = lessonId + "@" + now;

    @Mock
    private StreakService streakService;
    @Mock
    private DailyQuestService dailyQuestService;
    @InjectMocks
    private StudyEventHandler handler;

    @Test
    @DisplayName("A new lesson pays the XP of the message, and counts for three quests")
    void newLesson() {
        when(streakService.processActivity(userId, XpReason.LESSON, lessonAndTime, 15, now, true, true, new BadgeFacts(true, false, 200, 0))).thenReturn(true);

        handler.lessonCompleted(lesson(15, true));

        verify(dailyQuestService).recordProgress(userId, QuestType.LESSON_COUNT, 1);
        verify(dailyQuestService).recordProgress(userId, QuestType.XP_EARNED, 15);
        verify(dailyQuestService).recordProgress(userId, QuestType.PERFECT_SCORE, 1);
    }

    @Test
    @DisplayName("A repeated lesson is a day of study without XP, and counts for the quests")
    void repeatedLesson() {
        when(streakService.processActivity(userId, XpReason.LESSON_AGAIN, lessonAndTime, 0, now, false, false, new BadgeFacts(true, false, null, 0))).thenReturn(true);

        handler.lessonCompleted(lesson(0, false));

        verify(dailyQuestService).recordProgress(userId, QuestType.LESSON_COUNT, 1);
    }

    @Test
    @DisplayName("A message that already counted changes no quest")
    void theSameMessageTwice() {
        when(streakService.processActivity(userId, XpReason.LESSON, lessonAndTime, 15, now, true, true, new BadgeFacts(true, false, 200, 0))).thenReturn(false);

        handler.lessonCompleted(lesson(15, true));

        verifyNoInteractions(dailyQuestService);
    }

    @Test
    @DisplayName("A review that was due counts for the quests, and an early one doesn't")
    void reviews() {
        String cardAndTime = lessonId + "@" + now;
        when(streakService.processActivity(userId, XpReason.REVIEW, cardAndTime, 5, now, false, false, BadgeFacts.NONE)).thenReturn(true);
        when(streakService.processActivity(userId, XpReason.EARLY_REVIEW, cardAndTime, 0, now, false, false, BadgeFacts.NONE)).thenReturn(true);

        handler.reviewCompleted(review(5));
        handler.reviewCompleted(review(0));

        verify(dailyQuestService).recordProgress(userId, QuestType.REVIEW_COUNT, 1);
        verify(dailyQuestService).recordProgress(userId, QuestType.XP_EARNED, 5);
        verifyNoMoreInteractions(dailyQuestService);
    }

    @Test
    @DisplayName("A practice quiz is a day of study, but earns nothing")
    void practice() {
        handler.practiceCompleted(PracticeCompletedEvent.builder().userId(userId).timestamp(now).build());

        verify(streakService).processActivity(userId, XpReason.PRACTICE, now.toString(), 0, now, false, false, BadgeFacts.NONE);
        verifyNoInteractions(dailyQuestService);
    }

    private ReviewCompletedEvent review(int xpAwarded) {
        return ReviewCompletedEvent.builder().userId(userId).cardId(lessonId).quality(4).xpAwarded(xpAwarded).timestamp(now).build();
    }

    private LessonCompletedEvent lesson(int xpAwarded, boolean isNew) {
        return LessonCompletedEvent.builder().userId(userId).lessonId(lessonId).score(100.0).xpAwarded(xpAwarded)
                .firstCompletion(isNew).firstPerfectScore(isNew).moduleComplete(true).seconds(200).timestamp(now).build();
    }
}
