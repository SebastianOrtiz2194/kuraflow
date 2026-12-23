package com.kuraflow.progress.repository;

import com.kuraflow.progress.entity.SrsCard;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.OffsetDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Testcontainers(disabledWithoutDocker = true)
class SrsCardRepositoryTest {

    private static final OffsetDateTime NOW = OffsetDateTime.parse("2026-03-10T09:00:00Z");

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private SrsCardRepository srsCardRepository;

    @Test
    @DisplayName("Due cards include mature ones, and the longest wait comes first")
    void matureCardsComeBack() {
        UUID userId = UUID.randomUUID();
        SrsCard young = save(userId, "REVIEW", NOW.minusHours(1));
        SrsCard mature = save(userId, "GRADUATED", NOW.minusDays(1));
        save(userId, "REVIEW", NOW.plusDays(1));
        save(UUID.randomUUID(), "REVIEW", NOW.minusDays(1));

        assertThat(srsCardRepository.findByUserIdAndNextReviewLessThanEqualOrderByNextReview(userId, NOW))
                .extracting(SrsCard::getFlashcardId)
                .containsExactly(mature.getFlashcardId(), young.getFlashcardId());
    }

    private SrsCard save(UUID userId, String status, OffsetDateTime nextReview) {
        return srsCardRepository.saveAndFlush(SrsCard.builder()
                .userId(userId)
                .flashcardId(UUID.randomUUID())
                .status(status)
                .nextReview(nextReview)
                .build());
    }
}
