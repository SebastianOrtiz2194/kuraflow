package com.kuraflow.content.dto;

import jakarta.annotation.Nullable;
import java.util.Map;
import java.util.UUID;

public record LessonContentResponse(
    UUID id,
    String contentType,
    Integer sortOrder,
    @Nullable String title,
    Map<String, Object> body
) {}
