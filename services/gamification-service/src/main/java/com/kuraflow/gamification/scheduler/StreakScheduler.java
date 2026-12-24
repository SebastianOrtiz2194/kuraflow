package com.kuraflow.gamification.scheduler;

import com.kuraflow.gamification.service.StreakService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class StreakScheduler {

    private final StreakService streakService;

    /** Every hour, because midnight comes at another time in each place. */
    @Scheduled(cron = "0 5 * * * *")
    public void endStreaks() {
        streakService.cleanupExpiredStreaks();
    }
}
