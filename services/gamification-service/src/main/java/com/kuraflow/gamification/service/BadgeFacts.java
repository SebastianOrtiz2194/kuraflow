package com.kuraflow.gamification.service;

import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;

/**
 * What just happened, for the badges that the learner's totals can't answer.
 *
 * @param quickSeconds how long a new lesson with more than 90% took, or null
 */
public record BadgeFacts(boolean moduleComplete, boolean levelComplete, Integer quickSeconds, long knownCards) {

    public static final BadgeFacts NONE = new BadgeFacts(false, false, null, 0);

    private static final double GOOD_SCORE = 90;

    public static BadgeFacts of(LessonCompletedEvent event) {
        boolean isGood = event.isFirstCompletion() && event.getScore() > GOOD_SCORE;
        return new BadgeFacts(event.isModuleComplete(), event.isLevelComplete(), isGood ? event.getSeconds() : null, 0);
    }

    public static BadgeFacts of(ReviewCompletedEvent event) {
        return new BadgeFacts(false, false, null, event.getKnownCards());
    }
}
