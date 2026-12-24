package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.FlashcardCatalog;
import com.kuraflow.progress.dto.CardScheduleResponse;
import com.kuraflow.progress.dto.SrsDeckSummaryResponse;
import com.kuraflow.progress.dto.SrsReviewRequest;
import com.kuraflow.progress.dto.SrsStatsResponse;
import com.kuraflow.progress.entity.SrsCard;
import com.kuraflow.progress.repository.SrsCardRepository;
import com.kuraflow.progress.service.KafkaEventPublisher;
import com.kuraflow.progress.service.SrsService;
import com.kuraflow.shared.events.ReviewCompletedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class SrsServiceImpl implements SrsService {

    static final int MAX_CARDS_PER_REQUEST = 100;
    static final int REVIEW_XP = 5;

    private final SrsCardRepository srsCardRepository;
    private final FlashcardCatalog flashcardCatalog;
    private final KafkaEventPublisher kafkaEventPublisher;
    private final TransactionTemplate transaction;

    @Override
    public SrsCard reviewCard(UUID userId, UUID flashcardId, SrsReviewRequest request) {
        if (!srsCardRepository.existsByUserIdAndFlashcardId(userId, flashcardId)) {
            flashcardCatalog.requireCard(flashcardId);
        }

        Review review;
        try {
            review = recordReview(userId, flashcardId, request.getQuality());
        } catch (DataIntegrityViolationException sameCardReviewedConcurrently) {
            review = recordReview(userId, flashcardId, request.getQuality());
        }

        kafkaEventPublisher.publishReviewCompleted(review.event());
        return review.card();
    }

    private Review recordReview(UUID userId, UUID flashcardId, int quality) {
        return transaction.execute(status -> {
            OffsetDateTime now = OffsetDateTime.now();
            SrsCard card = srsCardRepository.findLockedByUserIdAndFlashcardId(userId, flashcardId)
                    .orElseGet(() -> newCard(userId, flashcardId));

            int xpAwarded = ReviewSchedule.isDue(card, now) ? REVIEW_XP : 0;
            apply(ReviewSchedule.after(card, quality, now), card, now);

            return new Review(
                    srsCardRepository.saveAndFlush(card),
                    ReviewCompletedEvent.builder()
                            .userId(userId)
                            .cardId(flashcardId)
                            .quality(quality)
                            .xpAwarded(xpAwarded)
                            .timestamp(now.toInstant())
                            .build());
        });
    }

    private static void apply(ReviewSchedule schedule, SrsCard card, OffsetDateTime now) {
        card.setRepetitions(schedule.repetitions());
        card.setIntervalDays(schedule.intervalDays());
        card.setEaseFactor(schedule.easeFactor());
        card.setLastReviewed(now);
        card.setNextReview(schedule.nextReview());

        if (schedule.intervalDays() > 21) {
            card.setStatus("GRADUATED");
        } else if (schedule.intervalDays() > 0) {
            card.setStatus("REVIEW");
        } else {
            card.setStatus("LEARNING");
        }
    }

    private static SrsCard newCard(UUID userId, UUID flashcardId) {
        return SrsCard.builder().userId(userId).flashcardId(flashcardId).nextReview(null).build();
    }

    private record Review(SrsCard card, ReviewCompletedEvent event) {}

    @Override
    @Transactional(readOnly = true)
    public List<CardScheduleResponse> getSchedules(UUID userId, List<UUID> flashcardIds) {
        if (flashcardIds.size() > MAX_CARDS_PER_REQUEST) {
            throw new IllegalArgumentException("Ask for at most " + MAX_CARDS_PER_REQUEST + " cards at a time");
        }

        Map<UUID, SrsCard> reviewed = srsCardRepository.findByUserIdAndFlashcardIdIn(userId, flashcardIds).stream()
                .collect(Collectors.toMap(SrsCard::getFlashcardId, Function.identity()));
        OffsetDateTime now = OffsetDateTime.now();

        return flashcardIds.stream()
                .map(id -> reviewed.getOrDefault(id, newCard(userId, id)))
                .map(card -> new CardScheduleResponse(card.getFlashcardId(), card.getNextReview(), daysByQuality(card, now)))
                .toList();
    }

    private static Map<Integer, Integer> daysByQuality(SrsCard card, OffsetDateTime now) {
        return IntStream.rangeClosed(0, 5).boxed().collect(Collectors.toMap(
                Function.identity(), quality -> ReviewSchedule.after(card, quality, now).daysFrom(now)));
    }

    @Override
    @Transactional(readOnly = true)
    public List<SrsCard> getDueCards(UUID userId) {
        return srsCardRepository.findByUserIdAndNextReviewBeforeAndStatusNot(userId, OffsetDateTime.now(), "GRADUATED");
    }

    @Override
    @Transactional(readOnly = true)
    public SrsStatsResponse getSrsStats(UUID userId) {
        List<SrsCard> cards = srsCardRepository.findByUserId(userId);
        long totalCards = cards.size();

        long learningCount = 0;
        long reviewCount = 0;
        long graduatedCount = 0;
        int totalRepetitions = 0;
        double sumEaseFactor = 0.0;
        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime tomorrow = now.plusDays(1);
        long dueToday = 0;
        long dueTomorrow = 0;

        for (SrsCard card : cards) {
            totalRepetitions += card.getRepetitions();
            sumEaseFactor += card.getEaseFactor().doubleValue();

            if ("GRADUATED".equalsIgnoreCase(card.getStatus())) {
                graduatedCount++;
            } else if ("REVIEW".equalsIgnoreCase(card.getStatus())) {
                reviewCount++;
            } else {
                learningCount++;
            }

            if (card.getNextReview() != null) {
                if (card.getNextReview().isBefore(now)) {
                    dueToday++;
                } else if (card.getNextReview().isBefore(tomorrow)) {
                    dueTomorrow++;
                }
            }
        }

        double averageEaseFactor = totalCards > 0 ? (sumEaseFactor / totalCards) : 2.50;
        double retentionRate = totalCards > 0 ? ((double) graduatedCount / totalCards) * 100.0 : 0.0;

        Map<String, Long> distribution = new HashMap<>();
        distribution.put("LEARNING", learningCount);
        distribution.put("REVIEW", reviewCount);
        distribution.put("GRADUATED", graduatedCount);

        return SrsStatsResponse.builder()
                .totalCards(totalCards)
                .learningCount(learningCount)
                .reviewCount(reviewCount)
                .graduatedCount(graduatedCount)
                .dueTodayCount(dueToday)
                .dueTomorrowCount(dueTomorrow)
                .retentionRate(Math.round(retentionRate * 10.0) / 10.0)
                .averageEaseFactor(Math.round(averageEaseFactor * 100.0) / 100.0)
                .totalRepetitions(totalRepetitions)
                .statusDistribution(distribution)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public SrsDeckSummaryResponse getDeckSummary(UUID userId, UUID deckId) {
        List<SrsCard> cards = srsCardRepository.findByUserId(userId);
        long totalCards = cards.size();
        long reviewedCards = cards.stream().filter(c -> c.getRepetitions() > 0).count();
        long graduatedCards = cards.stream().filter(c -> "GRADUATED".equalsIgnoreCase(c.getStatus())).count();
        double mastery = totalCards > 0 ? ((double) graduatedCards / totalCards) * 100.0 : 0.0;
        long dueCards = cards.stream().filter(c -> c.getNextReview() != null && c.getNextReview().isBefore(OffsetDateTime.now())).count();

        return SrsDeckSummaryResponse.builder()
                .deckId(deckId)
                .totalCards(totalCards)
                .reviewedCards(reviewedCards)
                .graduatedCards(graduatedCards)
                .masteryPercentage(Math.round(mastery * 10.0) / 10.0)
                .dueCards(dueCards)
                .build();
    }
}
