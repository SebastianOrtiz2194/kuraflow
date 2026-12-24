package com.kuraflow.user.service;

import com.kuraflow.shared.event.BadgeEarnedEvent;
import com.kuraflow.shared.event.StreakReminderEvent;
import com.kuraflow.shared.event.UserRegisteredEvent;
import com.kuraflow.user.entity.NotificationType;
import com.kuraflow.user.entity.UserSettings;
import com.kuraflow.user.repository.UserRepository;
import com.kuraflow.user.repository.UserSettingsRepository;
import com.kuraflow.user.service.PushNotificationService.PushMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaHandler;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@KafkaListener(topics = {"user.registered", "badge.earned", "streak.reminder"})
public class UserGamificationEventListener {

    private final PushNotificationService pushNotificationService;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final UserRepository userRepository;
    private final UserSettingsRepository userSettingsRepository;
    private final UserService userService;

    @KafkaHandler
    public void handleUserRegistered(UserRegisteredEvent event) {
        userService.createProfile(event.getUserId(), event.getEmail(), event.getDisplayName(), event.getAuthProvider());
    }

    @KafkaHandler
    public void handleBadgeEarned(BadgeEarnedEvent event) {
        String title = "New badge: " + event.getBadgeName();
        boolean isNew = notificationService.add(
                event.getUserId(), NotificationType.BADGE, event.getBadgeCode(), title, event.getBadgeDescription());
        if (isNew) {
            pushNotificationService.send(event.getUserId(), new PushMessage(title, event.getBadgeDescription(), "/profile"));
        }
    }

    @KafkaHandler
    public void handleStreakReminder(StreakReminderEvent event) {
        if (userRepository.markReminded(event.getUserId(), event.getTimestamp()) == 0) {
            return;
        }
        pushNotificationService.send(event.getUserId(), new PushMessage(
                "Your " + event.getCurrentStreak() + " day streak ends today",
                "One lesson or one review keeps it.", "/dashboard"));

        if (userSettingsRepository.findById(event.getUserId()).map(UserSettings::isReminderEmails).orElse(true)) {
            userRepository.findById(event.getUserId())
                    .ifPresent(user -> emailService.sendStreakReminderEmail(user.getEmail(), user.getDisplayName(), event.getCurrentStreak()));
        }
    }
}
