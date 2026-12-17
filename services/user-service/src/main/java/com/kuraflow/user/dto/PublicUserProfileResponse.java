package com.kuraflow.user.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record PublicUserProfileResponse(
        UUID id,
        String displayName,
        String avatarUrl,
        UUID preferredLanguageId,
        UUID currentLevelId,
        OffsetDateTime createdAt,
        long followersCount,
        long followingCount
) {
}
