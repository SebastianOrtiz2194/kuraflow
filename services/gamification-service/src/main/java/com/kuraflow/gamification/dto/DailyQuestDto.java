package com.kuraflow.gamification.dto;

import java.util.UUID;

public record DailyQuestDto(UUID id, String title, int targetCount, int currentCount, int xpReward,
                            boolean completed, boolean claimed) {}
