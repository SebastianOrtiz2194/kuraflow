package com.kuraflow.gamification.dto;

import java.util.UUID;

public record ClaimQuestResponse(UUID questId, int xpClaimed, int totalXp) {}
