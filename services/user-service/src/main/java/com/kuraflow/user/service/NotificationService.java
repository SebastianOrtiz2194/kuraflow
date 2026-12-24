package com.kuraflow.user.service;

import com.kuraflow.user.dto.NotificationResponse;
import com.kuraflow.user.entity.NotificationType;
import com.kuraflow.user.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** The list inside the app. */
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    /** Says if it is new. The same thing is only told once. */
    @Transactional
    public boolean add(UUID userId, NotificationType type, String subject, String title, String body) {
        return notificationRepository.createIfMissing(userId, type.name(), subject, title, body) > 0;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> latest(UUID userId) {
        return notificationRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(item -> new NotificationResponse(item.getId(), item.getType(), item.getSubject(), item.getTitle(),
                        item.getBody(), item.getCreatedAt(), item.getReadAt() == null))
                .toList();
    }

    @Transactional
    public void markAllRead(UUID userId) {
        notificationRepository.markAllRead(userId);
    }
}
