package com.kuraflow.shared.events;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class LessonCompletedEvent {
    private UUID userId;
    private UUID lessonId;
    private Double score;
    private int xpAwarded;
    private boolean firstCompletion;
    private boolean firstPerfectScore;
    /** Every lesson of the module is done, not only this one. */
    private boolean moduleComplete;
    private boolean levelComplete;
    /** How long the lesson took, or null when we don't know. */
    private Integer seconds;
    private Instant timestamp;
}
