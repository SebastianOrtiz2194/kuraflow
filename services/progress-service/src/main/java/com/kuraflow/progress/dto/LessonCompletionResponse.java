package com.kuraflow.progress.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record LessonCompletionResponse(UUID lessonId, BigDecimal bestScore, int attempts, int xpAwarded) {}
