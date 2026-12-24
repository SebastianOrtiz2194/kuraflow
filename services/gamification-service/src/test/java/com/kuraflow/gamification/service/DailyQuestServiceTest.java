package com.kuraflow.gamification.service;

import com.kuraflow.gamification.dto.DailyQuestDto;
import com.kuraflow.gamification.entity.QuestType;
import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.entity.XpReason;
import com.kuraflow.gamification.repository.DailyQuestRepository;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.gamification.repository.XpEntryRepository;
import com.kuraflow.shared.outbox.Outbox;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest
@Import({DailyQuestService.class, StreakService.class, BadgeService.class, XpService.class, PeopleService.class})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class DailyQuestServiceTest {

    private static final int AT_ONCE = 8;

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @MockitoBean
    private Outbox outbox;

    @Autowired
    private DailyQuestService dailyQuestService;
    @Autowired
    private StreakService streakService;
    @Autowired
    private DailyQuestRepository dailyQuestRepository;
    @Autowired
    private UserStreakRepository userStreakRepository;
    @Autowired
    private XpEntryRepository xpEntryRepository;

    private final UUID userId = UUID.randomUUID();

    @Test
    @DisplayName("Every day has the same four quests, in order")
    void createsTheQuestsOfTheDay() {
        assertThat(dailyQuestService.getDailyQuests(userId))
                .extracting(DailyQuestDto::title)
                .containsExactly("Finish 2 lessons", "Review 5 cards", "Earn 40 XP", "Get 100% in a lesson");
    }

    @Test
    @DisplayName("Requests at the same time create the quests once")
    void createsThemOnce() throws Exception {
        atOnce(() -> dailyQuestService.getDailyQuests(userId));

        assertThat(dailyQuestRepository.findByUserIdAndQuestDate(userId, LocalDate.now(ZoneOffset.UTC))).hasSize(4);
    }

    @Test
    @DisplayName("Progress at the same time all counts, and stops at the target")
    void countsEveryStep() throws Exception {
        atOnce(() -> {
            dailyQuestService.recordProgress(userId, QuestType.XP_EARNED, 4);
            return null;
        });
        assertThat(quest(QuestType.XP_EARNED)).satisfies(quest -> {
            assertThat(quest.currentCount()).isEqualTo(AT_ONCE * 4);
            assertThat(quest.completed()).isFalse();
        });

        dailyQuestService.recordProgress(userId, QuestType.XP_EARNED, 20);
        assertThat(quest(QuestType.XP_EARNED)).satisfies(quest -> {
            assertThat(quest.currentCount()).isEqualTo(40);
            assertThat(quest.completed()).isTrue();
        });
    }

    @Test
    @DisplayName("A finished quest pays once, however many times it is claimed")
    void paysOnce() throws Exception {
        dailyQuestService.recordProgress(userId, QuestType.PERFECT_SCORE, 1);
        UUID questId = quest(QuestType.PERFECT_SCORE).id();

        List<Boolean> paid = atOnce(() -> {
            try {
                return dailyQuestService.claimQuest(userId, questId).xpClaimed() == 50;
            } catch (IllegalStateException e) {
                return false;
            }
        });

        assertThat(paid).containsOnlyOnce(true);
        assertThat(quest(QuestType.PERFECT_SCORE).claimed()).isTrue();
        assertThat(userStreakRepository.findByUserId(userId)).get().satisfies(streak -> {
            assertThat(streak.getTotalXp()).isEqualTo(50);
            assertThat(streak.getCurrentStreak()).isZero();
        });
        assertThat(xpEntryRepository.findAll()).filteredOn(entry -> entry.getUserId().equals(userId)).singleElement()
                .satisfies(entry -> assertThat(entry.getReason()).isEqualTo(XpReason.QUEST));
    }

    @Test
    @DisplayName("Claims and lessons at the same time all add their XP")
    void keepsXpFromBoth() throws Exception {
        atOnce(() -> {
            streakService.addBonusXp(userId, 10, XpReason.QUEST, UUID.randomUUID().toString());
            streakService.processActivity(userId, XpReason.REVIEW, UUID.randomUUID().toString(), 5, Instant.now(), false, false, BadgeFacts.NONE);
            return null;
        });

        assertThat(userStreakRepository.findByUserId(userId)).get()
                .extracting(UserStreak::getTotalXp).isEqualTo(AT_ONCE * 15);
    }

    @Test
    @DisplayName("Unfinished quests and quests of other learners can't be claimed")
    void refusesOtherClaims() {
        UUID unfinished = quest(QuestType.LESSON_COUNT).id();
        assertThatThrownBy(() -> dailyQuestService.claimQuest(userId, unfinished))
                .isInstanceOf(IllegalStateException.class);

        dailyQuestService.recordProgress(userId, QuestType.PERFECT_SCORE, 1);
        UUID finished = quest(QuestType.PERFECT_SCORE).id();
        assertThatThrownBy(() -> dailyQuestService.claimQuest(UUID.randomUUID(), finished))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private DailyQuestDto quest(QuestType type) {
        return dailyQuestService.getDailyQuests(userId).get(type.ordinal());
    }

    private static <T> List<T> atOnce(Callable<T> action) throws Exception {
        CyclicBarrier start = new CyclicBarrier(AT_ONCE);
        try (var threads = Executors.newFixedThreadPool(AT_ONCE)) {
            List<Callable<T>> calls = IntStream.range(0, AT_ONCE).<Callable<T>>mapToObj(i -> () -> {
                start.await();
                return action.call();
            }).toList();
            return threads.invokeAll(calls).stream().map(future -> {
                try {
                    return future.get();
                } catch (Exception e) {
                    throw new AssertionError(e);
                }
            }).toList();
        }
    }
}
