package com.kuraflow.content.dto;

import java.util.List;
import java.util.UUID;

/** What finishing a lesson is worth, and the lessons that complete its module and its level. */
public record LessonPlaceResponse(int xpReward, List<UUID> moduleLessonIds, List<UUID> levelLessonIds) {}
