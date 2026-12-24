package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.FlashcardCatalog;
import com.kuraflow.progress.dto.CardScheduleResponse;
import com.kuraflow.progress.dto.SrsDeckSummaryResponse;
import com.kuraflow.progress.dto.SrsReviewRequest;
import com.kuraflow.progress.dto.SrsStatsResponse;
import com.kuraflow.progress.entity.SrsCard;
import com.kuraflow.progress.exception.FlashcardNotFoundException;
import com.kuraflow.progress.repository.SrsCardRepository;
import com.kuraflow.progress.service.KafkaEventPublisher;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SrsServiceImplTest {

    private final UUID userId = UUID.randomUUID();
    private final UUID cardId = UUID.randomUUID();

    @Mock
    private SrsCardRepository srsCardRepository;
    @Mock
    private FlashcardCatalog flashcardCatalog;
    @Mock
    private KafkaEventPublisher kafkaEventPublisher;

    private SrsServiceImpl srsService;

    @BeforeEach
    void setUp() {
        srsService = new SrsServiceImpl(srsCardRepository, flashcardCatalog, kafkaEventPublisher,
                new TransactionTemplate(mock(PlatformTransactionManager.class)));
    }

    @Test
    @DisplayName("reviewCard: Quality >= 3 advances repetition and interval (SM-2)")
    void reviewCard_GoodQualityAdvances() {
        givenCard(card(0, 0, OffsetDateTime.now().minusHours(1)));

        SrsCard result = review(5);

        assertThat(result.getRepetitions()).isEqualTo(1);
        assertThat(result.getIntervalDays()).isEqualTo(1);
        assertThat(result.getStatus()).isEqualTo("REVIEW");
    }

    @Test
    @DisplayName("reviewCard: Quality < 3 resets repetition (lapse)")
    void reviewCard_LowQualityResets() {
        givenCard(card(2, 6, OffsetDateTime.now().minusHours(1)));

        SrsCard result = review(ReviewSchedule.MIN_PASSING_QUALITY - 1);

        assertThat(result.getRepetitions()).isEqualTo(0);
        assertThat(result.getIntervalDays()).isEqualTo(1);
    }

    @Test
    @DisplayName("reviewCard: a card that is due earns XP")
    void dueCardEarnsXp() {
        givenCard(card(2, 6, OffsetDateTime.now().minusHours(1)));

        review(4);

        assertThat(publishedEvent().getXpAwarded()).isEqualTo(SrsServiceImpl.REVIEW_XP);
        verifyNoInteractions(flashcardCatalog);
    }

    @Test
    @DisplayName("reviewCard: a card practised before it is due earns nothing")
    void earlyReviewEarnsNothing() {
        givenCard(card(2, 6, OffsetDateTime.now().plusDays(3)));

        review(4);

        assertThat(publishedEvent().getXpAwarded()).isZero();
    }

    @Test
    @DisplayName("reviewCard: the first review of a card checks that it exists and earns XP")
    void firstReviewEarnsXp() {
        when(srsCardRepository.findLockedByUserIdAndFlashcardId(userId, cardId)).thenReturn(Optional.empty());
        when(srsCardRepository.saveAndFlush(any(SrsCard.class))).thenAnswer(i -> i.getArgument(0));

        SrsCard result = review(4);

        verify(flashcardCatalog).requireCard(cardId);
        assertThat(result.getRepetitions()).isEqualTo(1);
        assertThat(publishedEvent().getXpAwarded()).isEqualTo(SrsServiceImpl.REVIEW_XP);
    }

    @Test
    @DisplayName("reviewCard: a card that does not exist is refused and nothing is saved or published")
    void unknownCardIsRefused() {
        doThrow(new FlashcardNotFoundException(cardId)).when(flashcardCatalog).requireCard(cardId);

        assertThatThrownBy(() -> review(5)).isInstanceOf(FlashcardNotFoundException.class);

        verify(srsCardRepository, never()).saveAndFlush(any());
        verifyNoInteractions(kafkaEventPublisher);
    }

    @Test
    @DisplayName("getSchedules: promises for each rating the date that the review then saves")
    void promisedDaysMatchTheSavedReview() {
        SrsCard due = card(2, 6, OffsetDateTime.now().minusHours(1));
        when(srsCardRepository.findByUserIdAndFlashcardIdIn(userId, List.of(cardId))).thenReturn(List.of(due));
        givenCard(due);

        CardScheduleResponse promise = srsService.getSchedules(userId, List.of(cardId)).get(0);
        SrsCard saved = review(4);

        assertThat(promise.daysByQuality()).containsEntry(4, 15);
        assertThat(saved.getIntervalDays()).isEqualTo(15);
    }

    @Test
    @DisplayName("getSchedules: a card never reviewed comes back tomorrow, in the order asked")
    void newCardsComeBackTomorrow() {
        UUID other = UUID.randomUUID();
        when(srsCardRepository.findByUserIdAndFlashcardIdIn(userId, List.of(other, cardId))).thenReturn(List.of());

        List<CardScheduleResponse> schedules = srsService.getSchedules(userId, List.of(other, cardId));

        assertThat(schedules).extracting(CardScheduleResponse::flashcardId).containsExactly(other, cardId);
        assertThat(schedules).allSatisfy(schedule -> {
            assertThat(schedule.nextReview()).isNull();
            assertThat(schedule.daysByQuality().values()).containsOnly(1);
        });
    }

    @Test
    @DisplayName("getSchedules: refuses more cards than a deck can have")
    void tooManyCards() {
        List<UUID> cards = Stream.generate(UUID::randomUUID).limit(SrsServiceImpl.MAX_CARDS_PER_REQUEST + 1).toList();

        assertThatThrownBy(() -> srsService.getSchedules(userId, cards)).isInstanceOf(IllegalArgumentException.class);
    }

    private void givenCard(SrsCard card) {
        when(srsCardRepository.existsByUserIdAndFlashcardId(userId, cardId)).thenReturn(true);
        when(srsCardRepository.findLockedByUserIdAndFlashcardId(userId, cardId)).thenReturn(Optional.of(card));
        when(srsCardRepository.saveAndFlush(any(SrsCard.class))).thenAnswer(i -> i.getArgument(0));
    }

    private SrsCard card(int repetitions, int intervalDays, OffsetDateTime nextReview) {
        return SrsCard.builder()
                .userId(userId)
                .flashcardId(cardId)
                .repetitions(repetitions)
                .intervalDays(intervalDays)
                .nextReview(nextReview)
                .build();
    }

    private SrsCard review(int quality) {
        return srsService.reviewCard(userId, cardId, SrsReviewRequest.builder().quality(quality).build());
    }

    private ReviewCompletedEvent publishedEvent() {
        ArgumentCaptor<ReviewCompletedEvent> event = ArgumentCaptor.forClass(ReviewCompletedEvent.class);
        verify(kafkaEventPublisher).publishReviewCompleted(event.capture());
        return event.getValue();
    }

    @Test
    @DisplayName("getSrsStats: Computes retention rate, stage counts, and due cards")
    void getSrsStats_CalculatesMetrics() {
        SrsCard c1 = SrsCard.builder()
                .userId(userId)
                .status("GRADUATED")
                .easeFactor(new BigDecimal("2.60"))
                .repetitions(5)
                .nextReview(OffsetDateTime.now().plusDays(30))
                .build();

        SrsCard c2 = SrsCard.builder()
                .userId(userId)
                .status("REVIEW")
                .easeFactor(new BigDecimal("2.40"))
                .repetitions(2)
                .nextReview(OffsetDateTime.now().minusHours(2))
                .build();

        when(srsCardRepository.findByUserId(userId)).thenReturn(List.of(c1, c2));

        SrsStatsResponse stats = srsService.getSrsStats(userId);

        assertThat(stats.getTotalCards()).isEqualTo(2);
        assertThat(stats.getGraduatedCount()).isEqualTo(1);
        assertThat(stats.getReviewCount()).isEqualTo(1);
        assertThat(stats.getDueTodayCount()).isEqualTo(1);
        assertThat(stats.getRetentionRate()).isEqualTo(50.0);
    }

    @Test
    @DisplayName("getDeckSummary: Computes mastery percentage")
    void getDeckSummary_Success() {
        UUID deckId = UUID.randomUUID();

        SrsCard c1 = SrsCard.builder().userId(userId).status("GRADUATED").repetitions(4).build();
        SrsCard c2 = SrsCard.builder().userId(userId).status("LEARNING").repetitions(0).build();

        when(srsCardRepository.findByUserId(userId)).thenReturn(List.of(c1, c2));

        SrsDeckSummaryResponse summary = srsService.getDeckSummary(userId, deckId);

        assertThat(summary.getTotalCards()).isEqualTo(2);
        assertThat(summary.getGraduatedCards()).isEqualTo(1);
        assertThat(summary.getMasteryPercentage()).isEqualTo(50.0);
    }
}
