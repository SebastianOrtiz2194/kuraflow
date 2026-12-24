package com.kuraflow.content.dto;

import jakarta.annotation.Nullable;
import java.util.UUID;

public record FlashcardDeckResponse(
    UUID id,
    UUID moduleId,
    String title,
    @Nullable String description,
    Integer cardCount
) {}
