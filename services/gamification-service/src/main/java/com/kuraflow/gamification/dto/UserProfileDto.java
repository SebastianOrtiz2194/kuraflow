package com.kuraflow.gamification.dto;

import jakarta.annotation.Nullable;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileDto {
    private UUID userId;
    private String displayName;
    @Nullable
    private String avatarUrl;
    private Integer currentStreak;
    private Integer longestStreak;
    private Integer totalXp;
    private Integer totalLessonsCompleted;
    private Integer totalPerfectScores;
    private Integer streakFreezes;
    /** In XP. */
    private Integer streakFreezePrice;
    @Nullable
    private LocalDate lastActivity;
    @Nullable
    private Integer globalRank;
    @Nullable
    private Integer weeklyRank;
    private List<UserBadgeDto> badges;
}
