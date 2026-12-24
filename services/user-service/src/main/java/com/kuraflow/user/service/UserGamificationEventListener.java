package com.kuraflow.user.service;

import com.kuraflow.shared.event.BadgeEarnedEvent;
import com.kuraflow.shared.event.StreakReminderEvent;
import com.kuraflow.shared.event.UserRegisteredEvent;
import com.kuraflow.user.entity.NotificationType;
import com.kuraflow.user.entity.User;
import com.kuraflow.user.entity.UserSettings;
import com.kuraflow.user.repository.UserRepository;
import com.kuraflow.user.repository.UserSettingsRepository;
import com.kuraflow.user.service.PushNotificationService.PushMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.time.OffsetDateTime;

@Component
@Slf4j
@RequiredArgsConstructor
public class UserGamificationEventListener {

    private final PushNotificationService pushNotificationService;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final UserRepository userRepository;
    private final UserSettingsRepository userSettingsRepository;

    @KafkaListener(topics = "user.registered", groupId = "user-service-group")
    public void handleUserRegistered(UserRegisteredEvent event) {
        log.info("Received user.registered event for user: {} ({})", event.getUserId(), event.getEmail());
        try {
            if (!userRepository.existsById(event.getUserId())) {
                User user = User.builder()
                        .id(event.getUserId())
                        .email(event.getEmail())
                        .displayName(event.getDisplayName() != null ? event.getDisplayName() : event.getEmail().split("@")[0])
                        .authProvider(event.getAuthProvider() != null ? event.getAuthProvider() : "local")
                        .timezone("UTC")
                        .createdAt(OffsetDateTime.now())
                        .updatedAt(OffsetDateTime.now())
                        .build();
                userRepository.save(user);
                log.info("Successfully provisioned User entity for user: {}", event.getUserId());
            }
        } catch (Exception e) {
            log.error("Failed to process user.registered event for user: {}", event.getUserId(), e);
        }
    }

    @KafkaListener(topics = "badge.earned", groupId = "user-service-group")
    public void handleBadgeEarned(BadgeEarnedEvent event) {
        String title = "New badge: " + event.getBadgeName();
        boolean isNew = notificationService.add(
                event.getUserId(), NotificationType.BADGE, event.getBadgeCode(), title, event.getBadgeDescription());
        if (isNew) {
            pushNotificationService.send(event.getUserId(), new PushMessage(title, event.getBadgeDescription(), "/profile"));
        }
    }

    @KafkaListener(topics = "streak.reminder", groupId = "user-service-group")
    public void handleStreakReminder(StreakReminderEvent event) {
        pushNotificationService.send(event.getUserId(), new PushMessage(
                "Your " + event.getCurrentStreak() + " day streak ends today",
                "One lesson or one review keeps it.", "/dashboard"));

        if (userSettingsRepository.findById(event.getUserId()).map(UserSettings::isReminderEmails).orElse(true)) {
            userRepository.findById(event.getUserId())
                    .ifPresent(user -> emailService.sendStreakReminderEmail(user.getEmail(), user.getDisplayName(), event.getCurrentStreak()));
        }
    }
}
