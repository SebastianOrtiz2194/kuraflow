package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.FlashcardCatalog;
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

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SrsServiceImpl implements SrsService {

    static final int MIN_PASSING_QUALITY = 3;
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
                    .orElseGet(() -> SrsCard.builder()
                            .userId(userId)
                            .flashcardId(flashcardId)
                            .nextReview(now)
                            .build());

            int xpAwarded = isDue(card, now) ? REVIEW_XP : 0;
            schedule(card, quality, now);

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

    private static boolean isDue(SrsCard card, OffsetDateTime now) {
        return card.getNextReview() == null || !card.getNextReview().isAfter(now);
    }

    private static void schedule(SrsCard card, int quality, OffsetDateTime now) {
        int repetitions = card.getRepetitions();
        BigDecimal easeFactor = card.getEaseFactor();
        int intervalDays = card.getIntervalDays();

        if (quality >= MIN_PASSING_QUALITY) {
            if (repetitions == 0) {
                intervalDays = 1;
            } else if (repetitions == 1) {
                intervalDays = 6;
            } else {
                intervalDays = (int) Math.round(intervalDays * easeFactor.doubleValue());
            }
            repetitions++;
        } else {
            repetitions = 0;
            intervalDays = 1;
        }

        double easeFactorValue = easeFactor.doubleValue() + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
        if (easeFactorValue < 1.3) {
            easeFactorValue = 1.3;
        }

        card.setRepetitions(repetitions);
        card.setIntervalDays(intervalDays);
        card.setEaseFactor(BigDecimal.valueOf(easeFactorValue).setScale(2, RoundingMode.HALF_UP));
        card.setLastReviewed(now);
        card.setNextReview(now.plusDays(intervalDays));

        if (intervalDays > 21) {
            card.setStatus("GRADUATED");
        } else if (intervalDays > 0) {
            card.setStatus("REVIEW");
        } else {
            card.setStatus("LEARNING");
        }
    }

    private record Review(SrsCard card, ReviewCompletedEvent event) {}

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
