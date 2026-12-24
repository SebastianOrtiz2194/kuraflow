package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.FlashcardCatalog;
import com.kuraflow.progress.dto.SrsReviewRequest;
import com.kuraflow.progress.entity.SrsCard;
import com.kuraflow.progress.repository.SrsCardRepository;
import com.kuraflow.progress.service.KafkaEventPublisher;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.RepeatedTest;
import org.mockito.ArgumentCaptor;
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

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(SrsServiceImpl.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@Testcontainers(disabledWithoutDocker = true)
class ConcurrentReviewTest {

    @Container
    @SuppressWarnings("resource")
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:16-alpine");

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired
    private SrsServiceImpl srsService;
    @Autowired
    private SrsCardRepository srsCardRepository;
    @MockitoBean
    private FlashcardCatalog flashcardCatalog;
    @MockitoBean
    private KafkaEventPublisher kafkaEventPublisher;

    @RepeatedTest(10)
    @DisplayName("Two devices reviewing the same new card at once earn its XP only once")
    void newCardPaysOnce() {
        UUID userId = UUID.randomUUID();
        UUID cardId = UUID.randomUUID();

        reviewFromTwoDevices(userId, cardId);

        assertThat(awardedXp()).containsExactlyInAnyOrder(SrsServiceImpl.REVIEW_XP, 0);
    }

    @RepeatedTest(10)
    @DisplayName("Two devices reviewing the same due card at once earn its XP only once")
    void dueCardPaysOnce() {
        UUID userId = UUID.randomUUID();
        UUID cardId = UUID.randomUUID();
        srsCardRepository.saveAndFlush(SrsCard.builder().userId(userId).flashcardId(cardId)
                .repetitions(2).intervalDays(6).nextReview(OffsetDateTime.now().minusHours(1)).build());

        reviewFromTwoDevices(userId, cardId);

        assertThat(awardedXp()).containsExactlyInAnyOrder(SrsServiceImpl.REVIEW_XP, 0);
    }

    private void reviewFromTwoDevices(UUID userId, UUID cardId) {
        CyclicBarrier bothRequestsArrived = new CyclicBarrier(2);
        Stream.of(1, 2)
                .map(device -> CompletableFuture.runAsync(() -> {
                    awaitOther(bothRequestsArrived);
                    srsService.reviewCard(userId, cardId, SrsReviewRequest.builder().quality(4).build());
                }))
                .toList()
                .forEach(CompletableFuture::join);
    }

    private static void awaitOther(CyclicBarrier barrier) {
        try {
            barrier.await(5, TimeUnit.SECONDS);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private List<Integer> awardedXp() {
        ArgumentCaptor<ReviewCompletedEvent> events = ArgumentCaptor.forClass(ReviewCompletedEvent.class);
        verify(kafkaEventPublisher, times(2)).publishReviewCompleted(events.capture());
        return events.getAllValues().stream().map(ReviewCompletedEvent::getXpAwarded).toList();
    }
}
