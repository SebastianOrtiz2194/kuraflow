package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.UserStreak;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDate;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class UserStreakRepositoryTest {

    private static final LocalDate YESTERDAY = LocalDate.of(2026, 3, 9);

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private UserStreakRepository userStreakRepository;

    @Test
    @DisplayName("Finds only the running streaks that missed yesterday")
    void findsStreaksThatMissedADay() {
        UserStreak missedYesterday = save(4, YESTERDAY.minusDays(1));
        save(4, YESTERDAY);
        save(0, YESTERDAY.minusDays(1));
        save(0, null);

        assertThat(userStreakRepository.findByCurrentStreakGreaterThanAndLastActivityBefore(0, YESTERDAY))
                .extracting(UserStreak::getUserId)
                .containsExactly(missedYesterday.getUserId());
    }

    private UserStreak save(int currentStreak, LocalDate lastActivity) {
        return userStreakRepository.saveAndFlush(UserStreak.builder()
                .userId(UUID.randomUUID())
                .currentStreak(currentStreak)
                .lastActivity(lastActivity)
                .build());
    }
}
