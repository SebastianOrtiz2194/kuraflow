package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.UserStreakDto;
import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.repository.UserStreakRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StreakServiceTest {

    @Mock
    private UserStreakRepository userStreakRepository;

    @Mock
    private BadgeService badgeService;

    @Mock
    private LeaderboardService leaderboardService;

    @Mock
    private KafkaTemplate<String, Object> kafkaTemplate;

    @InjectMocks
    private StreakService streakService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(streakService, "streakUpdatedTopic", "streak.updated");
    }

    @Test
    @DisplayName("processActivity: First time activity starts 1-day streak and emits event")
    void processActivity_FirstTimeStartsStreak() {
        UUID userId = UUID.randomUUID();
        when(userStreakRepository.findByUserId(userId)).thenReturn(Optional.empty());
        when(userStreakRepository.save(any(UserStreak.class))).thenAnswer(i -> i.getArgument(0));

        streakService.processActivity(userId, Instant.now(), 20, true, true);

        verify(userStreakRepository).save(argThat(s ->
                s.getCurrentStreak() == 1 &&
                s.getLongestStreak() == 1 &&
                s.getTotalXp() == 20 &&
                s.getTotalLessonsCompleted() == 1 &&
                s.getTotalPerfectScores() == 1
        ));

        verify(leaderboardService).addXp(userId, 20);
        verify(badgeService).evaluateBadges(eq(userId), eq("LESSON_COMPLETED"), any());
        verify(kafkaTemplate).send(eq("streak.updated"), eq(userId.toString()), any());
    }

    @Test
    @DisplayName("processActivity: Repeating a lesson keeps the lesson and perfect-score counts")
    void processActivity_RepeatedLessonKeepsCounts() {
        UUID userId = UUID.randomUUID();
        UserStreak existing = UserStreak.builder()
                .userId(userId)
                .currentStreak(1)
                .longestStreak(1)
                .streakFreezes(0)
                .lastActivity(LocalDate.now(ZoneOffset.UTC))
                .totalXp(65)
                .totalLessonsCompleted(1)
                .totalPerfectScores(1)
                .build();
        when(userStreakRepository.findByUserId(userId)).thenReturn(Optional.of(existing));

        streakService.processActivity(userId, Instant.now(), 0, false, false);

        assertThat(existing.getTotalXp()).isEqualTo(65);
        assertThat(existing.getTotalLessonsCompleted()).isEqualTo(1);
        assertThat(existing.getTotalPerfectScores()).isEqualTo(1);
    }

    @Test
    @DisplayName("processActivity: Consecutive day activity increments streak")
    void processActivity_ConsecutiveDayIncrementsStreak() {
        UUID userId = UUID.randomUUID();
        UserStreak existing = UserStreak.builder()
                .userId(userId)
                .currentStreak(3)
                .longestStreak(3)
                .totalXp(100)
                .lastActivity(LocalDate.now().minusDays(1))
                .build();

        when(userStreakRepository.findByUserId(userId)).thenReturn(Optional.of(existing));
        when(userStreakRepository.save(any(UserStreak.class))).thenAnswer(i -> i.getArgument(0));

        streakService.processActivity(userId, Instant.now(), 15, false, false);

        verify(userStreakRepository).save(argThat(s ->
                s.getCurrentStreak() == 4 &&
                s.getLongestStreak() == 4
        ));
    }

    @Test
    @DisplayName("cleanupExpiredStreaks: a freeze keeps the streak until the learner comes back")
    void cleanup_FreezeSavesTheStreak() {
        UserStreak streak = missedDays(1, 1);
        when(userStreakRepository.findByUserId(streak.getUserId())).thenReturn(Optional.of(streak));

        streakService.cleanupExpiredStreaks();
        assertThat(streak.getCurrentStreak()).isEqualTo(5);

        streakService.processActivity(streak.getUserId(), Instant.now(), 5, false, false);
        assertThat(streak.getCurrentStreak()).isEqualTo(6);
        assertThat(streak.getStreakFreezes()).isZero();
    }

    @Test
    @DisplayName("cleanupExpiredStreaks: more missed days than freezes ends the streak and keeps the freezes")
    void cleanup_NotEnoughFreezes() {
        UserStreak streak = missedDays(2, 1);

        streakService.cleanupExpiredStreaks();

        assertThat(streak.getCurrentStreak()).isZero();
        assertThat(streak.getStreakFreezes()).isEqualTo(1);
    }

    @Test
    @DisplayName("cleanupExpiredStreaks: without freezes one missed day ends the streak")
    void cleanup_NoFreezes() {
        UserStreak streak = missedDays(1, 0);

        streakService.cleanupExpiredStreaks();

        assertThat(streak.getCurrentStreak()).isZero();
    }

    private UserStreak missedDays(int days, int freezes) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        UserStreak streak = UserStreak.builder()
                .userId(UUID.randomUUID())
                .currentStreak(5)
                .longestStreak(5)
                .streakFreezes(freezes)
                .lastActivity(today.minusDays(days + 1L))
                .build();
        when(userStreakRepository.findByCurrentStreakGreaterThanAndLastActivityBefore(0, today.minusDays(1)))
                .thenReturn(List.of(streak));
        return streak;
    }

    @Test
    @DisplayName("purchaseFreeze: Deducts 100 XP and grants 1 freeze")
    void purchaseFreeze_Success() {
        UUID userId = UUID.randomUUID();
        UserStreak existing = UserStreak.builder()
                .userId(userId)
                .totalXp(250)
                .streakFreezes(0)
                .build();

        when(userStreakRepository.findByUserId(userId)).thenReturn(Optional.of(existing));

        streakService.purchaseFreeze(userId);

        assertThat(existing.getTotalXp()).isEqualTo(150);
        assertThat(existing.getStreakFreezes()).isEqualTo(1);
        verify(userStreakRepository).save(existing);
    }

    @Test
    @DisplayName("purchaseFreeze: Throws IllegalStateException when XP is insufficient")
    void purchaseFreeze_InsufficientXp() {
        UUID userId = UUID.randomUUID();
        UserStreak existing = UserStreak.builder()
                .userId(userId)
                .totalXp(50)
                .streakFreezes(0)
                .build();

        when(userStreakRepository.findByUserId(userId)).thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> streakService.purchaseFreeze(userId))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Not enough XP");
    }
}
