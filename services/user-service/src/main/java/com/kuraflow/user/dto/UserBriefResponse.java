package com.kuraflow.user.dto;

import jakarta.annotation.Nullable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserBriefResponse {
    private UUID id;
    private String displayName;
    @Nullable
    private String avatarUrl;
}
