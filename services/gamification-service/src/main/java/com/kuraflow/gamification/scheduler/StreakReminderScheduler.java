package com.kuraflow.gamification.scheduler;

import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.gamification.repository.UserStreakRepository.EndingStreak;
import com.kuraflow.shared.event.StreakReminderEvent;
import com.kuraflow.shared.outbox.Outbox;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class StreakReminderScheduler {

    private static final int EVENING = 20;

    private final UserStreakRepository userStreakRepository;
    private final Outbox outbox;

    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void sendStreakReminders() {
        Instant now = Instant.now();
        List<EndingStreak> ending = userStreakRepository.findEndingToday(now, EVENING);
        for (EndingStreak streak : ending) {
            outbox.add("streak.reminder", streak.getUserId().toString(), StreakReminderEvent.class.getName(), StreakReminderEvent.builder()
                    .userId(streak.getUserId())
                    .currentStreak(streak.getCurrentStreak())
                    .timestamp(now)
                    .build());
        }
        log.info("Reminded {} learners of their streak", ending.size());
    }
}
