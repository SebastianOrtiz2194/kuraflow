package com.kuraflow.content.dto;

import jakarta.annotation.Nullable;
import java.util.UUID;

public record ModuleResponse(
    UUID id,
    UUID levelId,
    String type,
    String title,
    @Nullable String description,
    Integer sortOrder,
    @Nullable String iconUrl
) {}
