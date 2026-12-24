package com.kuraflow.gamification.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** The quests of every day, in the order that learners see them. */
@Getter
@RequiredArgsConstructor
public enum QuestType {
    LESSON_COUNT("Finish 2 lessons", 2, 30),
    REVIEW_COUNT("Review 5 cards", 5, 20),
    XP_EARNED("Earn 40 XP", 40, 40),
    PERFECT_SCORE("Get 100% in a lesson", 1, 50);

    private final String title;
    private final int target;
    private final int xpReward;
}
