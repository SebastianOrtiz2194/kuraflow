package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.Badge;
import com.kuraflow.gamification.entity.UserBadge;
import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.repository.BadgeRepository;
import com.kuraflow.gamification.repository.UserBadgeRepository;
import com.kuraflow.gamification.repository.UserStreakRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/** With the badges that the migrations really create. */
@DataJpaTest
@Import(BadgeService.class)
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class BadgeServiceTest {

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
    private LeaderboardService leaderboardService;
    @MockitoBean
    private KafkaTemplate<String, Object> kafkaTemplate;

    @Autowired
    private BadgeService badgeService;
    @Autowired
    private BadgeRepository badgeRepository;
    @Autowired
    private UserBadgeRepository userBadgeRepository;
    @Autowired
    private UserStreakRepository userStreakRepository;

    private final UUID userId = UUID.randomUUID();

    @Test
    @DisplayName("Every badge can be earned")
    void everyBadgeCanBeEarned() {
        givenTotals(365, 10_000, 75, 5);

        badgeService.evaluateBadges(userId, new BadgeFacts(true, true, 299, 50));

        assertThat(earned()).containsExactlyInAnyOrderElementsOf(badgeRepository.findAll().stream().map(Badge::getCode).toList());
    }

    @Test
    @DisplayName("A new learner has none, and just missing a target is not enough")
    void targetsAreExact() {
        givenTotals(2, 999, 0, 0);

        badgeService.evaluateBadges(userId, new BadgeFacts(false, false, 300, 49));

        assertThat(earned()).isEmpty();
    }

    @Test
    @DisplayName("A module, a level, a quick lesson and 50 known cards each give their own badge")
    void newFactsGiveTheirBadge() {
        givenTotals(0, 0, 0, 0);

        badgeService.evaluateBadges(userId, new BadgeFacts(true, false, null, 0));
        assertThat(earned()).containsExactly("MODULE_COMPLETE");
        badgeService.evaluateBadges(userId, new BadgeFacts(false, true, null, 0));
        assertThat(earned()).containsExactlyInAnyOrder("MODULE_COMPLETE", "LEVEL_UP");
        badgeService.evaluateBadges(userId, new BadgeFacts(false, false, 240, 0));
        assertThat(earned()).contains("QUICK_LEARNER").hasSize(3);
        badgeService.evaluateBadges(userId, new BadgeFacts(false, false, null, 50));
        assertThat(earned()).contains("SRS_MASTER");
    }

    @Test
    @DisplayName("A badge is given once, with its XP, and the learner hears about it")
    void aBadgeIsGivenOnce() {
        givenTotals(0, 200, 0, 0);

        badgeService.evaluateBadges(userId, new BadgeFacts(true, false, null, 0));
        badgeService.evaluateBadges(userId, new BadgeFacts(true, false, null, 0));

        assertThat(earned()).containsExactly("MODULE_COMPLETE");
        assertThat(userStreakRepository.findByUserId(userId)).get().extracting(UserStreak::getTotalXp).isEqualTo(450);
        verify(leaderboardService, times(1)).syncTotalXp(userId, 450);
        verify(kafkaTemplate, times(1)).send(eq("badge.earned"), eq(userId.toString()), any());
    }

    private void givenTotals(int currentStreak, int totalXp, int lessons, int perfectScores) {
        userStreakRepository.saveAndFlush(UserStreak.builder().userId(userId).currentStreak(currentStreak).totalXp(totalXp)
                .totalLessonsCompleted(lessons).totalPerfectScores(perfectScores).build());
    }

    private List<String> earned() {
        return userBadgeRepository.findByUserId(userId).stream().map(UserBadge::getBadge).map(Badge::getCode).toList();
    }
}
