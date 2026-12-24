package com.kuraflow.shared.event;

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
    private Instant timestamp;
}
