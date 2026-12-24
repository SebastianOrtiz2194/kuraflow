package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.LeaderboardEntryDto;
import com.kuraflow.gamification.dto.LeaderboardResponse;
import com.kuraflow.gamification.entity.Profile;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ZSetOperations;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Comparator;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Service
public class LeaderboardService {

    private static final int WEEKLY_RETENTION_WEEKS = 4;
    private static final int CLEANUP_LOOKBACK_WEEKS = 10;
    /** Until the message about the profile arrives. */
    static final String NAMELESS = "Learner";

    private final StringRedisTemplate redisTemplate;
    private final UserServiceClient userServiceClient;
    private final PeopleService peopleService;
    private final String weeklyKeyPrefix;
    private final String alltimeKey;
    private final int pageSize;

    public LeaderboardService(
            StringRedisTemplate redisTemplate,
            UserServiceClient userServiceClient,
            PeopleService peopleService,
            @Value("${app.leaderboard.weekly-key}") String weeklyKeyPrefix,
            @Value("${app.leaderboard.alltime-key}") String alltimeKey,
            @Value("${app.leaderboard.page-size}") int pageSize) {
        this.redisTemplate = redisTemplate;
        this.userServiceClient = userServiceClient;
        this.peopleService = peopleService;
        this.weeklyKeyPrefix = weeklyKeyPrefix;
        this.alltimeKey = alltimeKey;
        this.pageSize = pageSize;
    }

    /** Both scores come from the database, so writing them twice changes nothing. */
    public void setScores(UUID userId, long totalXp, long weeklyXp) {
        redisTemplate.opsForZSet().add(alltimeKey, userId.toString(), totalXp);
        redisTemplate.opsForZSet().add(getCurrentWeeklyKey(), userId.toString(), weeklyXp);
    }

    public void setAllTimeScores(Set<ZSetOperations.TypedTuple<String>> scores) {
        redisTemplate.opsForZSet().add(alltimeKey, scores);
    }

    public void setWeeklyScores(Set<ZSetOperations.TypedTuple<String>> scores) {
        redisTemplate.opsForZSet().add(getCurrentWeeklyKey(), scores);
    }

    /** Weeks start on Monday in UTC, at the same moment for everybody. */
    public static LocalDate currentMonday() {
        return LocalDate.now(ZoneOffset.UTC).with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    public LeaderboardResponse getAllTimeLeaderboard(UUID requestingUserId) {
        return getLeaderboard(alltimeKey, "alltime", requestingUserId);
    }

    public LeaderboardResponse getWeeklyLeaderboard(UUID requestingUserId) {
        return getLeaderboard(getCurrentWeeklyKey(), "weekly", requestingUserId);
    }

    public LeaderboardResponse getFriendsLeaderboard(UUID requestingUserId, String timeframe) {
        if (requestingUserId == null) {
            return LeaderboardResponse.builder()
                    .type("friends")
                    .entries(List.of())
                    .currentUser(null)
                    .totalParticipants(0L)
                    .build();
        }

        List<UUID> followingIds = userServiceClient.getFollowingIds(requestingUserId);
        Set<UUID> targetIds = new HashSet<>(followingIds);
        targetIds.add(requestingUserId);

        String key = timeframe.equals("alltime") ? alltimeKey : getCurrentWeeklyKey();

        List<LeaderboardEntryDto> entries = new ArrayList<>(targetIds.stream()
                .map(id -> LeaderboardEntryDto.builder().userId(id).score(scoreIn(key, id).orElse(0L)).build())
                .sorted(Comparator.comparing(LeaderboardEntryDto::getScore).reversed())
                .toList());
        for (int i = 0; i < entries.size(); i++) {
            entries.get(i).setRank(i + 1);
        }
        addNames(entries);
        LeaderboardEntryDto currentUser = entries.stream().filter(entry -> entry.getUserId().equals(requestingUserId)).findFirst().orElse(null);

        return LeaderboardResponse.builder()
                .type("friends")
                .entries(entries)
                .currentUser(currentUser)
                .totalParticipants((long) entries.size())
                .build();
    }

    public Optional<Integer> getAllTimeRank(UUID userId) {
        return rankIn(alltimeKey, userId);
    }

    public Optional<Integer> getWeeklyRank(UUID userId) {
        return rankIn(getCurrentWeeklyKey(), userId);
    }

    private Optional<Integer> rankIn(String key, UUID userId) {
        return Optional.ofNullable(redisTemplate.opsForZSet().reverseRank(key, userId.toString()))
                .map(zeroBasedRank -> zeroBasedRank.intValue() + 1);
    }

    private LeaderboardResponse getLeaderboard(String key, String type, UUID requestingUserId) {
        Set<ZSetOperations.TypedTuple<String>> top = redisTemplate.opsForZSet().reverseRangeWithScores(key, 0, pageSize - 1);
        List<LeaderboardEntryDto> entries = new ArrayList<>();
        for (ZSetOperations.TypedTuple<String> entry : top == null ? Set.<ZSetOperations.TypedTuple<String>>of() : top) {
            entries.add(LeaderboardEntryDto.builder()
                    .rank(entries.size() + 1)
                    .userId(UUID.fromString(entry.getValue()))
                    .score(entry.getScore() == null ? 0L : entry.getScore().longValue())
                    .build());
        }

        LeaderboardEntryDto currentUser = requestingUserId == null ? null : scoreIn(key, requestingUserId)
                .map(score -> LeaderboardEntryDto.builder()
                        .rank(rankIn(key, requestingUserId).orElse(null))
                        .userId(requestingUserId)
                        .score(score)
                        .build())
                .orElse(null);
        addNames(currentUser == null ? entries : Stream.concat(entries.stream(), Stream.of(currentUser)).toList());

        Long totalParticipants = redisTemplate.opsForZSet().zCard(key);
        return LeaderboardResponse.builder()
                .type(type)
                .entries(entries)
                .currentUser(currentUser)
                .totalParticipants(totalParticipants != null ? totalParticipants : 0L)
                .build();
    }

    private Optional<Long> scoreIn(String key, UUID userId) {
        return Optional.ofNullable(redisTemplate.opsForZSet().score(key, userId.toString())).map(Double::longValue);
    }

    private void addNames(List<LeaderboardEntryDto> entries) {
        Map<UUID, Profile> people = peopleService.find(entries.stream().map(LeaderboardEntryDto::getUserId).collect(Collectors.toSet()));
        for (LeaderboardEntryDto entry : entries) {
            Profile person = people.get(entry.getUserId());
            entry.setDisplayName(person == null ? NAMELESS : person.getDisplayName());
            entry.setAvatarUrl(person == null ? null : person.getAvatarUrl());
        }
    }

    private String getCurrentWeeklyKey() {
        String weekId = currentMonday().format(DateTimeFormatter.ISO_LOCAL_DATE);
        return weeklyKeyPrefix + ":" + weekId;
    }

    @Scheduled(cron = "0 1 0 * * MON", zone = "UTC")
    public void cleanupOldWeeklyLeaderboards() {
        log.info("Cleaning up old weekly leaderboards...");
        LocalDate newestExpiredWeek = currentMonday().minusWeeks(WEEKLY_RETENTION_WEEKS);

        for (int i = 0; i < CLEANUP_LOOKBACK_WEEKS; i++) {
            LocalDate weekToDelete = newestExpiredWeek.minusWeeks(i);
            String oldKey = weeklyKeyPrefix + ":" + weekToDelete.format(DateTimeFormatter.ISO_LOCAL_DATE);
            Boolean deleted = redisTemplate.delete(oldKey);
            if (Boolean.TRUE.equals(deleted)) {
                log.info("Deleted old weekly leaderboard: {}", oldKey);
            }
        }
    }
}
