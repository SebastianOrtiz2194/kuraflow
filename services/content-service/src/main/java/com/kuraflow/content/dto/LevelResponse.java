package com.kuraflow.content.dto;

import jakarta.annotation.Nullable;
import java.util.UUID;

public record LevelResponse(
    UUID id,
    UUID languageId,
    String code,
    String name,
    @Nullable String description,
    Integer sortOrder,
    Integer totalXpRequired
) {}
