package com.kuraflow.gamification.service;

import com.kuraflow.gamification.entity.UserStreak;
import com.kuraflow.gamification.entity.XpEntry;
import com.kuraflow.gamification.repository.UserStreakRepository;
import com.kuraflow.gamification.repository.XpEntryRepository;
import com.kuraflow.shared.events.LessonCompletedEvent;
import com.kuraflow.shared.events.PracticeCompletedEvent;
import com.kuraflow.shared.outbox.Outbox;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@Import({StudyEventHandler.class, DailyQuestService.class, StreakService.class, BadgeService.class, XpService.class, PeopleService.class})
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class TotalsMatchLedgerTest {

    @Container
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
    private StudyEventHandler handler;
    @Autowired
    private DailyQuestService dailyQuestService;
    @Autowired
    private XpEntryRepository xpEntryRepository;
    @Autowired
    private UserStreakRepository userStreakRepository;

    @Test
    @DisplayName("The total keeps the XP of a badge that comes when the quests of the day are already there")
    void keepsTheXpOfBadges() {
        UUID userId = UUID.randomUUID();
        handler.practiceCompleted(PracticeCompletedEvent.builder().userId(userId).timestamp(Instant.now()).build());
        dailyQuestService.getDailyQuests(userId);

        handler.lessonCompleted(LessonCompletedEvent.builder().userId(userId).lessonId(UUID.randomUUID()).score(100.0).xpAwarded(20)
                .firstCompletion(true).firstPerfectScore(true).timestamp(Instant.now()).build());

        assertThat(xpEntryRepository.findAll()).extracting(XpEntry::getAmount).containsExactlyInAnyOrder(0, 20, 20, 50);
        assertThat(userStreakRepository.findByUserId(userId)).get().extracting(UserStreak::getTotalXp).isEqualTo(90);
    }
}
