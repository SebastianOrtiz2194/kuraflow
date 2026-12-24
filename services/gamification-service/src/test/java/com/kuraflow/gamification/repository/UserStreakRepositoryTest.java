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
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class UserStreakRepositoryTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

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
    @DisplayName("Ends the streaks with more missed days than freezes, and nothing else")
    void endsStreaksWithoutFreezes() {
        UserStreak studiedYesterday = save(5, TODAY.minusDays(1), 0);
        UserStreak studiedToday = save(5, TODAY, 0);
        UserStreak saved = save(5, TODAY.minusDays(3), 2);
        UserStreak missedOne = save(5, TODAY.minusDays(2), 0);
        UserStreak missedTooMany = save(5, TODAY.minusDays(4), 2);
        save(0, TODAY.minusDays(9), 0);
        save(0, null, 0);

        assertThat(userStreakRepository.endStreaksWithoutFreezes(TODAY)).isEqualTo(2);

        assertThat(List.of(studiedYesterday, studiedToday, saved)).allSatisfy(streak -> assertThat(reload(streak).getCurrentStreak()).isEqualTo(5));
        assertThat(List.of(missedOne, missedTooMany)).allSatisfy(streak -> assertThat(reload(streak).getCurrentStreak()).isZero());
        assertThat(reload(missedTooMany).getStreakFreezes()).isEqualTo(2);
    }

    private UserStreak reload(UserStreak streak) {
        return userStreakRepository.findById(streak.getId()).orElseThrow();
    }

    private UserStreak save(int currentStreak, LocalDate lastActivity, int freezes) {
        return userStreakRepository.saveAndFlush(UserStreak.builder()
                .userId(UUID.randomUUID())
                .currentStreak(currentStreak)
                .lastActivity(lastActivity)
                .streakFreezes(freezes)
                .build());
    }
}
