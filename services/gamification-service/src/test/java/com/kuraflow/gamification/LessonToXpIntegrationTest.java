package com.kuraflow.gamification;

import com.kuraflow.gamification.dto.ActivityHeatmapDto;
import com.kuraflow.gamification.dto.ActivityItemDto;
import com.kuraflow.gamification.dto.DailyQuestDto;
import com.kuraflow.gamification.dto.LeaderboardEntryDto;
import com.kuraflow.gamification.dto.UserBadgeDto;
import com.kuraflow.gamification.dto.UserProfileDto;
import com.kuraflow.gamification.entity.XpEntry;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.XpEntryRepository;
import com.kuraflow.gamification.service.ActivityHistoryService;
import com.kuraflow.gamification.service.DailyQuestService;
import com.kuraflow.gamification.service.LeaderboardService;
import com.kuraflow.gamification.service.LeaderboardSync;
import com.kuraflow.gamification.service.OldHistoryImport;
import com.kuraflow.gamification.service.PeopleService;
import com.kuraflow.gamification.service.ProfileService;
import com.kuraflow.gamification.service.StreakService;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.ProfileChangedEvent;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import com.kuraflow.testsupport.ApiDescription;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.clients.producer.KafkaProducer;
import org.apache.kafka.clients.producer.ProducerRecord;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.apache.kafka.common.serialization.StringSerializer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.support.serializer.JacksonJsonSerializer;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.kafka.ConfluentKafkaContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import javax.sql.DataSource;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.awaitility.Awaitility.await;

/** From the message that progress-service sends to everything that the learner sees, with nothing faked in between. */
@AutoConfigureMockMvc
@SpringBootTest(properties = {
        "jwt.secret=test-secret-that-is-at-least-32-bytes-long",
        "spring.datasource.hikari.maximum-pool-size=2", "spring.datasource.hikari.connection-timeout=5000"})
@Testcontainers(disabledWithoutDocker = true)
class LessonToXpIntegrationTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");
    @Container
    @SuppressWarnings("resource")
    static final ConfluentKafkaContainer KAFKA = new ConfluentKafkaContainer("confluentinc/cp-kafka:8.1.1");
    @Container
    @SuppressWarnings("resource")
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);

    @DynamicPropertySource
    static void services(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.kafka.bootstrap-servers", KAFKA::getBootstrapServers);
        registry.add("spring.data.redis.host", REDIS::getHost);
        registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ProfileService profileService;
    @Autowired
    private DailyQuestService dailyQuestService;
    @Autowired
    private ActivityHistoryService activityHistoryService;

    @Autowired
    private PeopleService peopleService;
    @Autowired
    private LeaderboardService leaderboardService;
    @Autowired
    private LeaderboardSync leaderboardSync;
    @Autowired
    private XpEntryRepository xpEntryRepository;
    @Autowired
    private StringRedisTemplate redis;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private DataSource dataSource;
    @Autowired
    private StreakService streakService;
    @Autowired
    private OldHistoryImport oldHistoryImport;

    private final UUID userId = UUID.randomUUID();

    @Test
    @DisplayName("A lesson and a review become XP, a streak, badges, quests, a place on the leaderboard and history")
    void aLessonBecomesXp() {
        LessonCompletedEvent lesson = LessonCompletedEvent.builder()
                .userId(userId).lessonId(UUID.randomUUID()).score(100.0).xpAwarded(20).seconds(600)
                .firstCompletion(true).firstPerfectScore(true).timestamp(Instant.now()).build();
        sendBytes("user.profile-changed", "{this is not JSON");
        send("user.profile-changed", ProfileChangedEvent.builder()
                .userId(userId).displayName("Hana").timezone("Asia/Tokyo").changedAt(Instant.now()).build());
        send("user.profile-changed", ProfileChangedEvent.builder()
                .userId(userId).displayName("An old name").timezone("UTC").changedAt(Instant.now().minusSeconds(60)).build());
        await().atMost(Duration.ofSeconds(40)).until(() -> peopleService.zoneOf(userId).equals(ZoneId.of("Asia/Tokyo")));

        // Kafka can bring a message twice.
        send("lesson.completed", lesson);
        send("lesson.completed", lesson);
        send("review.completed", ReviewCompletedEvent.builder()
                .userId(userId).cardId(UUID.randomUUID()).quality(4).xpAwarded(5).timestamp(Instant.now()).build());

        // 20 for the lesson, 5 for the review, 20 for the first lesson and 50 for the first perfect score.
        await().atMost(Duration.ofSeconds(40)).untilAsserted(() ->
                assertThat(profileService.getUserProfile(userId).getTotalXp()).isEqualTo(95));

        UserProfileDto profile = profileService.getUserProfile(userId);
        assertThat(profile.getDisplayName()).isEqualTo("Hana");
        assertThat(profile.getLastActivity()).isEqualTo(LocalDate.ofInstant(lesson.getTimestamp(), ZoneId.of("Asia/Tokyo")));
        assertThat(profile.getCurrentStreak()).isEqualTo(1);
        assertThat(profile.getTotalLessonsCompleted()).isEqualTo(1);
        await().atMost(Duration.ofSeconds(5)).untilAsserted(() -> assertThat(profileService.getUserProfile(userId).getGlobalRank()).isEqualTo(1));
        assertThat(profile.getBadges()).extracting(UserBadgeDto::getCode).containsExactlyInAnyOrder("FIRST_LESSON", "PERFECT_SCORE");
        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                assertThat(dailyQuestService.getDailyQuests(userId)).extracting(DailyQuestDto::currentCount).containsExactly(1, 1, 25, 1));
        assertThat(activityHistoryService.getRecentActivities(userId)).extracting(ActivityItemDto::xpEarned).containsExactlyInAnyOrder(20, 5);
        assertThat(read("badge.earned", 2)).anyMatch(message -> message.contains("FIRST_LESSON")).anyMatch(message -> message.contains("PERFECT_SCORE"));
        assertThat(read("user.profile-changed-dlt", 1)).containsExactly("{this is not JSON");
        assertThat(entriesOf(userId)).extracting(XpEntry::getAmount).containsExactlyInAnyOrder(20, 5, 20, 50);

        redis.getConnectionFactory().getConnection().serverCommands().flushAll();
        assertThat(profileService.getUserProfile(userId).getGlobalRank()).isNull();
        leaderboardSync.rebuild();
        assertThat(leaderboardService.getAllTimeLeaderboard(userId).getCurrentUser().getScore()).isEqualTo(95);
        assertThat(leaderboardService.getWeeklyLeaderboard(userId).getCurrentUser().getScore()).isEqualTo(95);
        assertThat(activityHistoryService.getHeatmap(userId, 30)).last().satisfies(today -> assertThat(today.getXp()).isEqualTo(25));
    }

    @Test
    @DisplayName("XP that comes with a request needs one connection, and is on the leaderboard soon after")
    void bonusXpReachesTheLeaderboard() throws SQLException {
        try (Connection busy = dataSource.getConnection()) {
            assertThat(busy.isValid(1)).isTrue();
            streakService.addBonusXp(userId, 30, XpReason.QUEST, "quest");
        }

        await().atMost(Duration.ofSeconds(5)).untilAsserted(() ->
                assertThat(leaderboardService.getWeeklyLeaderboard(userId).getCurrentUser()).extracting(LeaderboardEntryDto::getScore).isEqualTo(30L));
    }

    @Test
    @DisplayName("Study days from before the ledger come over once, with the same total and the same week")
    void oldStudyDaysComeOver() {
        Instant now = Instant.now();
        LocalDate today = LocalDate.ofInstant(now, ZoneOffset.UTC);
        LocalDate longAgo = today.minusDays(40);
        jdbc.update("INSERT INTO gamification_schema.user_streaks (user_id, total_xp) VALUES (?, 70)", userId);
        jdbc.update("INSERT INTO gamification_schema.xp_entries (user_id, amount, reason, source, created_at) VALUES (?, 70, 'BEFORE', 'total', NOW())", userId);
        redis.opsForHash().putAll("activity:daily:" + userId, Map.of(today.toString(), "3:30", longAgo.toString(), "2:25"));
        redis.opsForList().rightPushAll("activity:" + userId, List.of(
                "{\"type\":\"REVIEW_COMPLETED\",\"description\":\"Reviewed a flashcard\",\"xpEarned\":5,\"timestamp\":\"" + now + "\"}",
                "{\"type\":\"LESSON_COMPLETED\",\"description\":\"Completed lesson\",\"xpEarned\":20,\"timestamp\":\"" + now + "\"}"));

        oldHistoryImport.importAll();
        oldHistoryImport.importAll();
        leaderboardSync.rebuild();

        assertThat(entriesOf(userId)).extracting(XpEntry::getAmount).containsExactlyInAnyOrder(70, -55, 20, 5, 5, 25, 0);
        assertThat(activityHistoryService.getHeatmap(userId, 60)).filteredOn(day -> day.getCount() > 0)
                .extracting(ActivityHeatmapDto::getDate, ActivityHeatmapDto::getCount, ActivityHeatmapDto::getXp)
                .containsExactly(tuple(longAgo, 2, 25), tuple(today, 3, 30));
        assertThat(activityHistoryService.getRecentActivities(userId)).extracting(ActivityItemDto::description)
                .containsExactly("Reviewed a flashcard", "Completed lesson");
        assertThat(leaderboardService.getWeeklyLeaderboard(userId).getCurrentUser().getScore()).isEqualTo(30);
        assertThat(leaderboardService.getAllTimeLeaderboard(userId).getCurrentUser().getScore()).isEqualTo(70);
    }

    @Test
    @DisplayName("The web app knows this version of the API")
    void apiDescriptionIsUpToDate() throws Exception {
        ApiDescription.isUpToDate(mvc, "gamification");
    }

    private List<XpEntry> entriesOf(UUID learner) {
        return xpEntryRepository.findAll().stream().filter(entry -> entry.getUserId().equals(learner)).toList();
    }

    private static void sendBytes(String topic, String text) {
        try (KafkaProducer<String, String> producer = new KafkaProducer<>(Map.of("bootstrap.servers", KAFKA.getBootstrapServers()), new StringSerializer(), new StringSerializer())) {
            ProducerRecord<String, String> message = new ProducerRecord<>(topic, "key", text);
            message.headers().add("__TypeId__", "profileChanged".getBytes(StandardCharsets.UTF_8));
            producer.send(message);
        }
    }

    /** With the same names for the types as progress-service. */
    private static void send(String topic, Object event) {
        Map<String, Object> config = Map.of(
                "bootstrap.servers", KAFKA.getBootstrapServers(),
                JacksonJsonSerializer.TYPE_MAPPINGS, "lessonCompleted:" + LessonCompletedEvent.class.getName() + ",reviewCompleted:" + ReviewCompletedEvent.class.getName() + ",profileChanged:" + ProfileChangedEvent.class.getName());
        JacksonJsonSerializer<Object> json = new JacksonJsonSerializer<>();
        json.configure(config, false);
        try (KafkaProducer<String, Object> producer = new KafkaProducer<>(config, new StringSerializer(), json)) {
            producer.send(new ProducerRecord<>(topic, "key", event));
        }
    }

    private static List<String> read(String topic, int count) {
        Map<String, Object> config = Map.of("bootstrap.servers", KAFKA.getBootstrapServers(), "group.id", "test-" + topic, "auto.offset.reset", "earliest");
        try (KafkaConsumer<String, String> consumer = new KafkaConsumer<>(config, new StringDeserializer(), new StringDeserializer())) {
            consumer.subscribe(List.of(topic));
            List<String> messages = new ArrayList<>();
            await().atMost(Duration.ofSeconds(20)).until(() -> {
                consumer.poll(Duration.ofMillis(500)).forEach(message -> messages.add(message.value()));
                return messages.size() >= count;
            });
            return messages;
        }
    }
}
