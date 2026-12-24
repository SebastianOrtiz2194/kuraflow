package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.gamification.repository.XpEntryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.data.redis.core.Cursor;
import org.springframework.data.redis.core.ScanOptions;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Before there was a ledger, study days and the history were only in Redis. This brings them over, once for each
 * learner. Their XP is part of the BEFORE entry, so another BEFORE entry takes it away again and the total stays.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OldHistoryImport {

    static final String DAYS_KEY = "activity:daily:";
    static final String RECENT_KEY = "activity:";
    private static final Duration KEPT_IN_REDIS = Duration.ofDays(30);

    private record Activity(String description, int xpEarned, Instant timestamp) {
        LocalDate day() {
            return LocalDate.ofInstant(timestamp, ZoneOffset.UTC);
        }
    }

    private record Day(LocalDate date, int things, int xp, Instant at) {}

    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transaction;
    private final UserStreakRepository userStreakRepository;
    private final XpEntryRepository xpEntryRepository;

    /** Before the leaderboards are built again, because the ledger has to know what was earned this week. */
    @Order(0)
    @EventListener(ApplicationReadyEvent.class)
    public void importAll() {
        try (Cursor<String> keys = redis.scan(ScanOptions.scanOptions().match(DAYS_KEY + "*").count(500).build())) {
            keys.forEachRemaining(this::importOne);
        } catch (Exception e) {
            log.error("The old study days wait for the next start", e);
        }
    }

    private void importOne(String daysKey) {
        String learner = daysKey.substring(DAYS_KEY.length());
        try {
            List<Activity> recent = recentOf(learner);
            List<Day> days = daysOf(daysKey, recent);
            if (Boolean.TRUE.equals(transaction.execute(status -> store(UUID.fromString(learner), days, recent)))) {
                redis.expire(daysKey, KEPT_IN_REDIS);
                redis.expire(RECENT_KEY + learner, KEPT_IN_REDIS);
                log.info("Brought over {} study days of user {}", days.size(), learner);
            }
        } catch (Exception e) {
            log.error("The old study days of user {} wait for the next start", learner, e);
        }
    }

    private boolean store(UUID userId, List<Day> days, List<Activity> recent) {
        if (userStreakRepository.findAndLock(userId) == null) {
            return false;
        }
        int xp = days.stream().mapToInt(Day::xp).sum() + recent.stream().mapToInt(Activity::xpEarned).sum();
        if (xpEntryRepository.addOnce(userId, -xp, XpReason.BEFORE.name(), "history", Instant.now()) == 0) {
            return false;
        }
        for (Day day : days) {
            xpEntryRepository.addOldDay(userId, day.things(), day.xp(), "old/" + day.date(), day.at());
        }
        // The newest is the first one in Redis and has to be the last one here.
        for (int i = recent.size() - 1; i >= 0; i--) {
            Activity activity = recent.get(i);
            xpEntryRepository.addOnce(userId, activity.xpEarned(), reasonOf(activity).name(), "old/" + activity.timestamp() + "/" + i, activity.timestamp());
        }
        return true;
    }

    /** The last 20 things, with their exact time. */
    private List<Activity> recentOf(String learner) {
        List<String> items = redis.opsForList().range(RECENT_KEY + learner, 0, -1);
        return items == null ? List.of() : items.stream().map(item -> objectMapper.readValue(item, Activity.class)).toList();
    }

    /** What each day has besides the recent things. Of these only the day is known, and it was the day in UTC. */
    private List<Day> daysOf(String daysKey, List<Activity> recent) {
        List<Day> days = new ArrayList<>();
        for (Map.Entry<String, String> entry : redis.<String, String>opsForHash().entries(daysKey).entrySet()) {
            LocalDate date = LocalDate.parse(entry.getKey());
            String[] thingsAndXp = entry.getValue().split(":");
            List<Activity> known = recent.stream().filter(activity -> activity.day().equals(date)).toList();
            int things = Integer.parseInt(thingsAndXp[0]) - known.size();
            int xp = Integer.parseInt(thingsAndXp[1]) - known.stream().mapToInt(Activity::xpEarned).sum();
            Instant noon = date.atTime(LocalTime.NOON).toInstant(ZoneOffset.UTC);
            Instant at = known.stream().map(Activity::timestamp).filter(noon::isAfter).min(Instant::compareTo).orElse(noon);
            if (things > 0) {
                days.add(new Day(date, things, Math.max(xp, 0), at));
            }
        }
        return days;
    }

    private static XpReason reasonOf(Activity activity) {
        return XpReason.HISTORY.stream().filter(reason -> reason.getDescription().equals(activity.description())).findFirst().orElse(XpReason.EARLIER);
    }
}
