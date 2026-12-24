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
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserGamificationEventListenerTest {

    private static final PushMessage BADGE_MESSAGE = new PushMessage("New badge: Week One", "Maintain a 7-day streak", "/profile");
    private static final PushMessage REMINDER = new PushMessage("Your 6 day streak ends today", "One lesson or one review keeps it.", "/dashboard");

    private final UUID userId = UUID.randomUUID();

    @Mock
    private PushNotificationService pushNotificationService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private EmailService emailService;
    @Mock
    private UserRepository userRepository;
    @Mock
    private UserSettingsRepository userSettingsRepository;
    @Mock
    private UserService userService;

    @InjectMocks
    private UserGamificationEventListener listener;

    @Test
    @DisplayName("A new account gets its profile")
    void createsTheProfile() {
        listener.handleUserRegistered(UserRegisteredEvent.builder()
                .userId(userId).email("newuser@kuraflow.com").displayName("New User").authProvider("local").timestamp(Instant.now()).build());

        verify(userService).createProfile(userId, "newuser@kuraflow.com", "New User", "local");
    }

    @Test
    @DisplayName("A new badge goes to the list and to the browser")
    void tellsAboutABadge() {
        when(notificationService.add(userId, NotificationType.BADGE, "STREAK_7", BADGE_MESSAGE.title(), BADGE_MESSAGE.body())).thenReturn(true);

        listener.handleBadgeEarned(badge());

        verify(pushNotificationService).send(userId, BADGE_MESSAGE);
    }

    @Test
    @DisplayName("The same badge event twice is told once")
    void tellsAboutABadgeOnce() {
        when(notificationService.add(userId, NotificationType.BADGE, "STREAK_7", BADGE_MESSAGE.title(), BADGE_MESSAGE.body())).thenReturn(false);

        listener.handleBadgeEarned(badge());

        verifyNoInteractions(pushNotificationService);
    }

    @Test
    @DisplayName("A reminder goes to the browser and by email")
    void remindsByEmail() {
        when(userRepository.markReminded(eq(userId), any())).thenReturn(1);
        when(userSettingsRepository.findById(userId)).thenReturn(Optional.empty());
        when(userRepository.findById(userId)).thenReturn(Optional.of(User.builder().id(userId).email("hana@kuraflow.com").displayName("Hana").build()));

        listener.handleStreakReminder(reminder());

        verify(pushNotificationService).send(userId, REMINDER);
        verify(emailService).sendStreakReminderEmail("hana@kuraflow.com", "Hana", 6);
    }

    @Test
    @DisplayName("Who turned off reminder emails gets none")
    void respectsTheSettings() {
        when(userRepository.markReminded(eq(userId), any())).thenReturn(1);
        when(userSettingsRepository.findById(userId)).thenReturn(Optional.of(UserSettings.builder().userId(userId).reminderEmails(false).build()));

        listener.handleStreakReminder(reminder());

        verify(pushNotificationService).send(userId, REMINDER);
        verifyNoInteractions(emailService);
    }

    @Test
    @DisplayName("The same reminder twice is sent once")
    void remindsOnce() {
        when(userRepository.markReminded(eq(userId), any())).thenReturn(0);

        listener.handleStreakReminder(reminder());

        verifyNoInteractions(pushNotificationService, emailService);
    }

    private BadgeEarnedEvent badge() {
        return BadgeEarnedEvent.builder().userId(userId).badgeCode("STREAK_7").badgeName("Week One")
                .badgeDescription("Maintain a 7-day streak").timestamp(System.currentTimeMillis()).build();
    }

    private StreakReminderEvent reminder() {
        return StreakReminderEvent.builder().userId(userId).currentStreak(6).timestamp(Instant.now()).build();
    }
}
