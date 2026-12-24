package com.kuraflow.user.service;

import com.kuraflow.shared.outbox.Outbox;
import com.kuraflow.user.dto.NotificationResponse;
import com.kuraflow.user.dto.SettingsDto;
import com.kuraflow.user.dto.UserProfileResponse;
import com.kuraflow.user.entity.NotificationType;
import com.kuraflow.user.entity.User;
import com.kuraflow.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** What an account keeps on the server: its settings and its notifications. */
@DataJpaTest
@Import({UserService.class, NotificationService.class})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class AccountDataTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @MockitoBean
    private Outbox outbox;
    @Autowired
    private UserService userService;
    @Autowired
    private NotificationService notificationService;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private TestEntityManager entityManager;

    private UUID hana;
    private UUID ken;

    @BeforeEach
    void createUsers() {
        hana = createUser("Hana");
        ken = createUser("Ken");
    }

    @Test
    @DisplayName("Settings are null until they are saved, and the last ones win")
    void savesSettings() {
        assertThat(profile(hana).getSettings()).isNull();

        userService.saveSettings(hana, null, new SettingsDto("ja", 50, true, "system", true));
        SettingsDto last = new SettingsDto("en", 100, false, "dark", false);
        userService.saveSettings(hana, null, last);
        entityManager.flush();
        entityManager.clear();

        assertThat(profile(hana).getSettings()).isEqualTo(last);
        assertThat(profile(ken).getSettings()).isNull();
    }

    @Test
    @DisplayName("A new follower is told once, also after following again")
    void tellsAboutAFollowerOnce() {
        userService.followUser(ken, hana);
        userService.unfollowUser(ken, hana);
        userService.followUser(ken, hana);

        assertThat(notificationService.latest(hana)).singleElement().satisfies(item -> {
            assertThat(item.type()).isEqualTo(NotificationType.FOLLOWER);
            assertThat(item.title()).isEqualTo("Ken follows you");
            assertThat(item.isNew()).isTrue();
        });
        assertThat(notificationService.latest(ken)).isEmpty();
    }

    @Test
    @DisplayName("Reading the list only reads your own")
    void readsYourOwn() {
        notificationService.add(hana, NotificationType.BADGE, "STREAK_3", "New badge: First Steps", "Maintain a 3-day streak");
        notificationService.add(ken, NotificationType.BADGE, "STREAK_3", "New badge: First Steps", "Maintain a 3-day streak");
        assertThat(profile(hana).getUnreadNotifications()).isEqualTo(1);

        notificationService.markAllRead(hana);
        entityManager.clear();

        assertThat(profile(hana).getUnreadNotifications()).isZero();
        assertThat(notificationService.latest(hana)).extracting(NotificationResponse::isNew).containsExactly(false);
        assertThat(profile(ken).getUnreadNotifications()).isEqualTo(1);
    }

    private UserProfileResponse profile(UUID userId) {
        return userService.getOrProvisionOwnProfile(userId, null, null);
    }

    private UUID createUser(String name) {
        return userRepository.saveAndFlush(User.builder().id(UUID.randomUUID()).email(name + "@kuraflow.com").displayName(name).build()).getId();
    }
}
