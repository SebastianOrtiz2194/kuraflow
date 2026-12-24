package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.client.FlashcardCatalog;
import com.kuraflow.progress.dto.CardScheduleResponse;
import com.kuraflow.progress.dto.CardStages;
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
    static final int FAMILIAR_AFTER_DAYS = 7;
    static final int KNOWN_AFTER_DAYS = 21;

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

            SrsCard saved = srsCardRepository.saveAndFlush(card);
            long knownCards = saved.getIntervalDays() > KNOWN_AFTER_DAYS
                    ? srsCardRepository.countByUserIdAndIntervalDaysGreaterThan(userId, KNOWN_AFTER_DAYS) : 0;

            return new Review(
                    saved,
                    ReviewCompletedEvent.builder()
                            .userId(userId)
                            .cardId(flashcardId)
                            .quality(quality)
                            .xpAwarded(xpAwarded)
                            .knownCards(knownCards)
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

        if (schedule.intervalDays() > KNOWN_AFTER_DAYS) {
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
        return srsCardRepository.findByUserIdAndNextReviewLessThanEqualOrderByNextReview(userId, OffsetDateTime.now());
    }

    @Override
    @Transactional(readOnly = true)
    public SrsStatsResponse getSrsStats(UUID userId) {
        OffsetDateTime now = OffsetDateTime.now();
        CardStages stages = srsCardRepository.countStages(userId, FAMILIAR_AFTER_DAYS, KNOWN_AFTER_DAYS);
        long dueNow = srsCardRepository.countByUserIdAndNextReviewLessThanEqual(userId, now);
        long dueByTomorrow = srsCardRepository.countByUserIdAndNextReviewLessThanEqual(userId, now.plusDays(1));
        return new SrsStatsResponse(stages.started(), stages.familiar(), stages.known(), dueNow, dueByTomorrow - dueNow);
    }
}
