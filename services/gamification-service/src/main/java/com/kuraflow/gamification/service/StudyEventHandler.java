package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.QuestType;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * XP, streak, badges and quests of one message, all in one transaction. Kafka can bring a message twice:
 * what was done and when is written in the ledger, so the second time changes nothing.
 */
@Service
@RequiredArgsConstructor
public class StudyEventHandler {

    private static final double PERFECT_SCORE = 100;

    private final StreakService streakService;
    private final DailyQuestService dailyQuestService;

    @Transactional
    public void lessonCompleted(LessonCompletedEvent event) {
        UUID userId = event.getUserId();
        XpReason reason = event.isFirstCompletion() ? XpReason.LESSON : XpReason.LESSON_AGAIN;
        boolean isNew = streakService.processActivity(userId, reason, event.getLessonId() + "@" + event.getTimestamp(),
                event.getXpAwarded(), event.getTimestamp(), event.isFirstCompletion(), event.isFirstPerfectScore(), BadgeFacts.of(event));
        if (!isNew) {
            return;
        }
        dailyQuestService.recordProgress(userId, QuestType.LESSON_COUNT, 1);
        dailyQuestService.recordProgress(userId, QuestType.XP_EARNED, event.getXpAwarded());
        if (event.getScore() >= PERFECT_SCORE) {
            dailyQuestService.recordProgress(userId, QuestType.PERFECT_SCORE, 1);
        }
    }

    @Transactional
    public void reviewCompleted(ReviewCompletedEvent event) {
        UUID userId = event.getUserId();
        boolean wasDue = event.getXpAwarded() > 0;
        boolean isNew = streakService.processActivity(userId, wasDue ? XpReason.REVIEW : XpReason.EARLY_REVIEW,
                event.getCardId() + "@" + event.getTimestamp(), event.getXpAwarded(), event.getTimestamp(), false, false, BadgeFacts.of(event));
        if (isNew && wasDue) {
            dailyQuestService.recordProgress(userId, QuestType.REVIEW_COUNT, 1);
            dailyQuestService.recordProgress(userId, QuestType.XP_EARNED, event.getXpAwarded());
        }
    }

    @Transactional
    public void practiceCompleted(PracticeCompletedEvent event) {
        streakService.processActivity(event.getUserId(), XpReason.PRACTICE, event.getTimestamp().toString(), 0,
                event.getTimestamp(), false, false, BadgeFacts.NONE);
    }
}
