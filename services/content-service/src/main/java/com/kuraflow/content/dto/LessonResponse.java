package com.kuraflow.content.dto;

import jakarta.annotation.Nullable;
import java.util.UUID;

public record LessonResponse(
    UUID id,
    UUID moduleId,
    String title,
    @Nullable String shortTitle,
    @Nullable String sign,
    @Nullable String description,
    Integer sortOrder,
    Integer estimatedMinutes,
    Integer xpReward
) {}
