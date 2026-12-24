package com.kuraflow.content.dto;

import jakarta.annotation.Nullable;
import java.util.List;
import java.util.UUID;

public record LessonDetailResponse(
    UUID id,
    UUID moduleId,
    String title,
    @Nullable String shortTitle,
    @Nullable String sign,
    @Nullable String description,
    Integer estimatedMinutes,
    Integer xpReward,
    List<LessonContentResponse> contents
) {}
