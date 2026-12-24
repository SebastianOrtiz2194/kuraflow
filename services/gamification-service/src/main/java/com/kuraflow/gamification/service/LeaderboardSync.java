package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.gamification.repository.XpEntryRepository;
import com.kuraflow.gamification.repository.XpEntryRepository.Score;
import com.kuraflow.gamification.service.XpService.XpChanged;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.DefaultTypedTuple;
import org.springframework.data.redis.core.ZSetOperations.TypedTuple;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.stream.Collectors;

/** Keeps the leaderboards in Redis the same as the XP ledger. */
@Slf4j
@Service
@RequiredArgsConstructor
public class LeaderboardSync {

    private final LeaderboardService leaderboardService;
    private final UserStreakRepository userStreakRepository;
    private final XpEntryRepository xpEntryRepository;

    /**
     * The XP is safe already, so a problem with Redis only delays the leaderboard. This has its own thread: the
     * request still has its connection to the database here, and must not wait for a second one or for Redis.
     */
    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW, readOnly = true)
    public void onXpChanged(XpChanged change) {
        try {
            UUID userId = change.userId();
            int total = userStreakRepository.findByUserId(userId).map(UserStreak::getTotalXp).orElse(0);
            leaderboardService.setScores(userId, total, xpEntryRepository.earnedSince(userId, monday()));
        } catch (Exception e) {
            log.warn("The leaderboard of user {} waits for the next change or the next night", change.userId(), e);
        }
    }

    /** At the start, for a Redis that lost its data, and every night. */
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 10 0 * * *", zone = "UTC")
    @Transactional(readOnly = true)
    public void rebuild() {
        try {
            write(userStreakRepository.findAllScores(), leaderboardService::setAllTimeScores);
            write(xpEntryRepository.scoresSince(monday()), leaderboardService::setWeeklyScores);
        } catch (Exception e) {
            log.error("The leaderboards could not be rebuilt", e);
        }
    }

    private static void write(List<Score> scores, Consumer<Set<TypedTuple<String>>> leaderboard) {
        if (!scores.isEmpty()) {
            leaderboard.accept(scores.stream()
                    .map(score -> new DefaultTypedTuple<>(score.userId().toString(), (double) score.xp()))
                    .collect(Collectors.toSet()));
        }
    }

    private static Instant monday() {
        return LeaderboardService.currentMonday().atStartOfDay(ZoneOffset.UTC).toInstant();
    }
}
