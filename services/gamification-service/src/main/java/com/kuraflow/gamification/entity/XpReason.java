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
    /** A day from before there was a ledger, when only the number of things and their XP were kept. */
    EARLIER(null, null),
    QUEST(null, null),
    BADGE(null, null),
    FREEZE(null, null),
    /** The total from before there was a ledger. */
    BEFORE(null, null);

    /** What the history shows. */
    public static final List<XpReason> HISTORY = Arrays.stream(values()).filter(reason -> reason.activityType != null).toList();
    /** What makes a day count. */
    public static final List<XpReason> STUDY = Arrays.stream(values()).filter(reason -> reason.activityType != null || reason == EARLIER).toList();

    private final String activityType;
    private final String description;
}
