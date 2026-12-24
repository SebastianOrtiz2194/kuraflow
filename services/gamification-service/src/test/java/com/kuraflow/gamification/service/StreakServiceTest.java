package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.UserStreakDto;
import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.gamification.repository.XpEntryRepository;
import com.kuraflow.gamification.service.XpService.XpChanged;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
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
    private XpEntryRepository xpEntryRepository;

    @Mock
    private PeopleService peopleService;

    @Mock
    private ApplicationEventPublisher events;

    private StreakService streakService;

    @BeforeEach
    void setUp() {
        streakService = new StreakService(userStreakRepository, badgeService, new XpService(xpEntryRepository, events), peopleService);
        lenient().when(peopleService.zoneOf(any())).thenReturn(ZoneOffset.UTC);
        lenient().when(xpEntryRepository.addOnce(any(), anyInt(), anyString(), anyString(), any())).thenReturn(1);
    }

    @Test
    @DisplayName("processActivity: First time activity starts 1-day streak and emits event")
    void processActivity_FirstTimeStartsStreak() {
        UUID userId = UUID.randomUUID();
        when(userStreakRepository.lockFor(userId)).thenReturn(UserStreak.builder().userId(userId).build());
        when(userStreakRepository.save(any(UserStreak.class))).thenAnswer(i -> i.getArgument(0));

        streakService.processActivity(userId, XpReason.LESSON, "lesson", 20, Instant.now(), true, true, BadgeFacts.NONE);

        verify(userStreakRepository).save(argThat(s ->
                s.getCurrentStreak() == 1 &&
                s.getLongestStreak() == 1 &&
                s.getTotalXp() == 20 &&
                s.getTotalLessonsCompleted() == 1 &&
                s.getTotalPerfectScores() == 1
        ));

        verify(xpEntryRepository).addOnce(eq(userId), eq(20), eq("LESSON"), eq("lesson"), any());
        verify(events).publishEvent(new XpChanged(userId));
        verify(badgeService).evaluateBadges(userId, BadgeFacts.NONE);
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

        streakService.processActivity(userId, XpReason.LESSON, "lesson", 0, Instant.now(), false, false, BadgeFacts.NONE);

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

        streakService.processActivity(userId, XpReason.LESSON, "lesson", 15, Instant.now(), false, false, BadgeFacts.NONE);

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

        streakService.processActivity(streak.getUserId(), XpReason.LESSON, "lesson", 5, Instant.now(), false, false, BadgeFacts.NONE);

        assertThat(streak.getCurrentStreak()).isEqualTo(6);
        assertThat(streak.getStreakFreezes()).isZero();
    }

    @Test
    @DisplayName("processActivity: a streak that ended already starts again, and keeps its freezes")
    void processActivity_KeepsFreezesOfAnEndedStreak() {
        UserStreak streak = UserStreak.builder()
                .userId(UUID.randomUUID())
                .currentStreak(0)
                .longestStreak(5)
                .streakFreezes(1)
                .lastActivity(LocalDate.now(ZoneOffset.UTC).minusDays(2))
                .build();
        when(userStreakRepository.lockFor(streak.getUserId())).thenReturn(streak);

        streakService.processActivity(streak.getUserId(), XpReason.LESSON, "lesson", 5, Instant.now(), false, false, BadgeFacts.NONE);

        assertThat(streak.getCurrentStreak()).isEqualTo(1);
        assertThat(streak.getStreakFreezes()).isEqualTo(1);
    }

    @Test
    @DisplayName("processActivity: the same source twice changes nothing")
    void processActivity_CountsOnce() {
        UserStreak streak = UserStreak.builder().userId(UUID.randomUUID()).currentStreak(5).totalXp(100).lastActivity(LocalDate.now(ZoneOffset.UTC).minusDays(1)).build();
        when(userStreakRepository.lockFor(streak.getUserId())).thenReturn(streak);
        when(xpEntryRepository.addOnce(any(), anyInt(), anyString(), anyString(), any())).thenReturn(0);

        assertThat(streakService.processActivity(streak.getUserId(), XpReason.LESSON, "lesson", 20, Instant.now(), true, true, BadgeFacts.NONE)).isFalse();

        assertThat(streak.getTotalXp()).isEqualTo(100);
        assertThat(streak.getCurrentStreak()).isEqualTo(5);
        verifyNoInteractions(badgeService, events);
    }

    @Test
    @DisplayName("processActivity: the day is the one where the learner is")
    void processActivity_UsesTheDayOfTheLearner() {
        UUID userId = UUID.randomUUID();
        // 23 March at 23:30 in New York is already the 24th in UTC.
        Instant lateEvening = Instant.parse("2026-03-24T03:30:00Z");
        when(peopleService.zoneOf(userId)).thenReturn(ZoneId.of("America/New_York"));
        UserStreak streak = UserStreak.builder().userId(userId).currentStreak(5).longestStreak(5).lastActivity(LocalDate.of(2026, 3, 22)).build();
        when(userStreakRepository.lockFor(userId)).thenReturn(streak);

        streakService.processActivity(userId, XpReason.LESSON, "lesson", 20, lateEvening, true, false, BadgeFacts.NONE);

        assertThat(streak.getCurrentStreak()).isEqualTo(6);
        assertThat(streak.getLastActivity()).isEqualTo(LocalDate.of(2026, 3, 23));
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
        verify(xpEntryRepository).addOnce(eq(userId), eq(-100), eq("FREEZE"), anyString(), any());
        verify(events).publishEvent(new XpChanged(userId));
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
