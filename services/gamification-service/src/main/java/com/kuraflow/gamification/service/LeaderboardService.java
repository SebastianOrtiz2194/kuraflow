package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.LeaderboardEntryDto;
import com.kuraflow.gamification.dto.LeaderboardResponse;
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
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
public class LeaderboardService {

    private static final int WEEKLY_RETENTION_WEEKS = 4;
    private static final int CLEANUP_LOOKBACK_WEEKS = 10;

    private final StringRedisTemplate redisTemplate;
    private final UserServiceClient userServiceClient;
    private final String weeklyKeyPrefix;
    private final String alltimeKey;
    private final int pageSize;

    public LeaderboardService(
            StringRedisTemplate redisTemplate,
            UserServiceClient userServiceClient,
            @Value("${app.leaderboard.weekly-key}") String weeklyKeyPrefix,
            @Value("${app.leaderboard.alltime-key}") String alltimeKey,
            @Value("${app.leaderboard.page-size}") int pageSize) {
        this.redisTemplate = redisTemplate;
        this.userServiceClient = userServiceClient;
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

    /** Weeks start on Monday, in UTC like the days. */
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

        List<LeaderboardEntryDto> entries = new ArrayList<>();
        for (UUID id : targetIds) {
            String userIdStr = id.toString();
            Double score = redisTemplate.opsForZSet().score(key, userIdStr);
            if (score != null) {
                entries.add(LeaderboardEntryDto.builder()
                        .userId(id)
                        .score(score.longValue())
                        .build());
            } else {
                entries.add(LeaderboardEntryDto.builder()
                        .userId(id)
                        .score(0L)
                        .build());
            }
        }

        entries.sort((a, b) -> Long.compare(b.getScore(), a.getScore()));

        int rank = 1;
        for (LeaderboardEntryDto entry : entries) {
            entry.setRank(rank++);
        }

        userServiceClient.batchFetchProfiles(targetIds);

        LeaderboardEntryDto currentUser = null;
        for (LeaderboardEntryDto entry : entries) {
            entry.setDisplayName(userServiceClient.getDisplayName(entry.getUserId()));
            entry.setAvatarUrl(userServiceClient.getAvatarUrl(entry.getUserId()));
            if (entry.getUserId().equals(requestingUserId)) {
                currentUser = entry;
            }
        }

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
        Set<ZSetOperations.TypedTuple<String>> topEntries = 
                redisTemplate.opsForZSet().reverseRangeWithScores(key, 0, pageSize - 1);

        Set<UUID> userIdsToFetch = new HashSet<>();

        List<LeaderboardEntryDto> entries = new ArrayList<>();
        int rank = 1;

        if (topEntries != null) {
            for (ZSetOperations.TypedTuple<String> entry : topEntries) {
                UUID userId = UUID.fromString(entry.getValue());
                userIdsToFetch.add(userId);
                entries.add(LeaderboardEntryDto.builder()
                        .rank(rank++)
                        .userId(userId)
                        .displayName(null)
                        .score(entry.getScore() != null ? entry.getScore().longValue() : 0L)
                        .build());
            }
        }

        if (requestingUserId != null) {
            userIdsToFetch.add(requestingUserId);
        }

        userServiceClient.batchFetchProfiles(userIdsToFetch);

        for (LeaderboardEntryDto entry : entries) {
            entry.setDisplayName(userServiceClient.getDisplayName(entry.getUserId()));
            entry.setAvatarUrl(userServiceClient.getAvatarUrl(entry.getUserId()));
        }

        LeaderboardEntryDto currentUser = null;
        if (requestingUserId != null) {
            String userIdStr = requestingUserId.toString();
            Long userRank = redisTemplate.opsForZSet().reverseRank(key, userIdStr);
            Double userScore = redisTemplate.opsForZSet().score(key, userIdStr);
            
            if (userRank != null && userScore != null) {
                currentUser = LeaderboardEntryDto.builder()
                        .rank(userRank.intValue() + 1)
                        .userId(requestingUserId)
                        .displayName(userServiceClient.getDisplayName(requestingUserId))
                        .avatarUrl(userServiceClient.getAvatarUrl(requestingUserId))
                        .score(userScore.longValue())
                        .build();
            }
        }

        Long totalParticipants = redisTemplate.opsForZSet().zCard(key);

        return LeaderboardResponse.builder()
                .type(type)
                .entries(entries)
                .currentUser(currentUser)
                .totalParticipants(totalParticipants != null ? totalParticipants : 0L)
                .build();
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
