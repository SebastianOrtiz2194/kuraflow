package com.kuraflow.user.dto;

import com.kuraflow.user.entity.NotificationType;

import java.time.OffsetDateTime;
import java.util.UUID;

public record NotificationResponse(UUID id, NotificationType type, String subject, String title, String body,
                                   OffsetDateTime createdAt, boolean isNew) {}
