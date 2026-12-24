package com.kuraflow.user.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

/** All of them together, because the page always knows all of them. */
public record SettingsDto(
        @NotNull @Pattern(regexp = "ja|en") String course,
        @NotNull @Min(10) @Max(500) Integer dailyGoal,
        @NotNull Boolean sounds,
        @NotNull @Pattern(regexp = "light|dark|system") String theme,
        @NotNull Boolean reminderEmails) {}
