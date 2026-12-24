package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.UserStreakDto;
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
        when(userStreakRepository.lockFor(userId)).thenReturn(UserStreak.builder().userId(userId).build());
        when(userStreakRepository.save(any(UserStreak.class))).thenAnswer(i -> i.getArgument(0));

        streakService.processActivity(userId, Instant.now(), 20, true, true, BadgeFacts.NONE);

        verify(userStreakRepository).save(argThat(s ->
                s.getCurrentStreak() == 1 &&
                s.getLongestStreak() == 1 &&
                s.getTotalXp() == 20 &&
                s.getTotalLessonsCompleted() == 1 &&
                s.getTotalPerfectScores() == 1
        ));

        verify(leaderboardService).addXp(userId, 20);
        verify(badgeService).evaluateBadges(userId, BadgeFacts.NONE);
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
        when(userStreakRepository.lockFor(userId)).thenReturn(existing);

        streakService.processActivity(userId, Instant.now(), 0, false, false, BadgeFacts.NONE);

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

        when(userStreakRepository.lockFor(userId)).thenReturn(existing);
        when(userStreakRepository.save(any(UserStreak.class))).thenAnswer(i -> i.getArgument(0));

        streakService.processActivity(userId, Instant.now(), 15, false, false, BadgeFacts.NONE);

        verify(userStreakRepository).save(argThat(s ->
                s.getCurrentStreak() == 4 &&
                s.getLongestStreak() == 4
        ));
    }

    @Test
    @DisplayName("processActivity: a freeze covers one missed day")
    void processActivity_FreezeSavesTheStreak() {
        UserStreak streak = UserStreak.builder()
                .userId(UUID.randomUUID())
                .currentStreak(5)
                .longestStreak(5)
                .streakFreezes(1)
                .lastActivity(LocalDate.now(ZoneOffset.UTC).minusDays(2))
                .build();
        when(userStreakRepository.lockFor(streak.getUserId())).thenReturn(streak);

        streakService.processActivity(streak.getUserId(), Instant.now(), 5, false, false, BadgeFacts.NONE);

        assertThat(streak.getCurrentStreak()).isEqualTo(6);
        assertThat(streak.getStreakFreezes()).isZero();
    }

    @Test
    @DisplayName("purchaseFreeze: Deducts 100 XP from the total and the all-time leaderboard, and grants 1 freeze")
    void purchaseFreeze_Success() {
        UUID userId = UUID.randomUUID();
        UserStreak existing = UserStreak.builder()
                .userId(userId)
                .totalXp(250)
                .streakFreezes(0)
                .build();

        when(userStreakRepository.lockFor(userId)).thenReturn(existing);

        UserStreakDto after = streakService.purchaseFreeze(userId);

        assertThat(after.getTotalXp()).isEqualTo(150);
        assertThat(after.getStreakFreezes()).isEqualTo(1);
        verify(userStreakRepository).save(existing);
        verify(leaderboardService).syncTotalXp(userId, 150);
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

        when(userStreakRepository.lockFor(userId)).thenReturn(existing);

        assertThatThrownBy(() -> streakService.purchaseFreeze(userId))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("Not enough XP");
    }
}
