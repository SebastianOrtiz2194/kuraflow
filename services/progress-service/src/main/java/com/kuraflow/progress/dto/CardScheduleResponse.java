package com.kuraflow.progress.dto;

import jakarta.annotation.Nullable;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

public record CardScheduleResponse(
        UUID flashcardId,
        @Schema(description = "Null when the learner has not reviewed the card yet")
        @Nullable OffsetDateTime nextReview,
        @Schema(description = "Days until the next review for each quality rating, 0 to 5")
        Map<Integer, Integer> daysByQuality) {
}
