package com.kuraflow.user.dto;

import jakarta.annotation.Nullable;
import java.time.OffsetDateTime;
import java.util.UUID;

public record PublicUserProfileResponse(
        UUID id,
        String displayName,
        @Nullable String avatarUrl,
        @Nullable UUID preferredLanguageId,
        @Nullable UUID currentLevelId,
        OffsetDateTime createdAt,
        long followersCount,
        long followingCount
) {
}
