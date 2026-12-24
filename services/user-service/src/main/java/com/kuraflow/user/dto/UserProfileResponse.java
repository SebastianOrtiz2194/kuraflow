package com.kuraflow.user.dto;

import jakarta.annotation.Nullable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.UUID;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserProfileResponse {
    private UUID id;
    private String email;
    private String displayName;
    @Nullable
    private String avatarUrl;
    private String authProvider;
    @Nullable
    private UUID preferredLanguageId;
    @Nullable
    private UUID currentLevelId;
    private String timezone;
    private OffsetDateTime createdAt;
    private Long followersCount;
    private Long followingCount;
    private Long unreadNotifications;
    /** Null until the learner saves them for the first time. */
    @Nullable
    private SettingsDto settings;
}
