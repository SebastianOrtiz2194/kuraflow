package com.kuraflow.gamification.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.util.Arrays;
import java.util.List;

@Getter
@RequiredArgsConstructor
public enum XpReason {
    LESSON("LESSON_COMPLETED", "Completed lesson"),
    LESSON_AGAIN("LESSON_COMPLETED", "Practiced a lesson again"),
    REVIEW("REVIEW_COMPLETED", "Reviewed a flashcard"),
    EARLY_REVIEW("REVIEW_COMPLETED", "Practised a flashcard early"),
    PRACTICE("PRACTICE_COMPLETED", "Did a practice quiz"),
    QUEST(null, null),
    BADGE(null, null),
    FREEZE(null, null),
    /** The total from before there was a ledger. */
    BEFORE(null, null);

    /** Study makes a day count, and it is in the history. */
    public static final List<XpReason> STUDY = Arrays.stream(values()).filter(reason -> reason.activityType != null).toList();

    private final String activityType;
    private final String description;
}
