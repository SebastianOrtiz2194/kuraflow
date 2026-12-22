package com.kuraflow.shared.events;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LessonCompletedEvent {
    private UUID userId;
    private UUID lessonId;
    private Double score;
    private int xpAwarded;
    private boolean firstCompletion;
    private boolean firstPerfectScore;
    private Instant timestamp;
}
