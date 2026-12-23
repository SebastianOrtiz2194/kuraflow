package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.entity.SrsCard;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.OffsetDateTime;

/** What a rating does to a card, following SM-2. */
record ReviewSchedule(int repetitions, int intervalDays, BigDecimal easeFactor, OffsetDateTime nextReview) {

    static final int MIN_PASSING_QUALITY = 3;

    private static final double MIN_EASE_FACTOR = 1.3;

    static ReviewSchedule after(SrsCard card, int quality, OffsetDateTime now) {
        boolean remembered = quality >= MIN_PASSING_QUALITY;
        if (remembered && !isDue(card, now)) {
            return new ReviewSchedule(card.getRepetitions(), card.getIntervalDays(), card.getEaseFactor(), card.getNextReview());
        }

        int intervalDays = remembered ? nextInterval(card) : 1;
        return new ReviewSchedule(
                remembered ? card.getRepetitions() + 1 : 0,
                intervalDays,
                nextEaseFactor(card.getEaseFactor(), quality),
                now.plusDays(intervalDays));
    }

    static boolean isDue(SrsCard card, OffsetDateTime now) {
        return card.getNextReview() == null || !card.getNextReview().isAfter(now);
    }

    int daysFrom(OffsetDateTime now) {
        return Math.max(1, (int) Math.ceil(Duration.between(now, nextReview).toMinutes() / (24 * 60.0)));
    }

    private static int nextInterval(SrsCard card) {
        return switch (card.getRepetitions()) {
            case 0 -> 1;
            case 1 -> 6;
            default -> (int) Math.round(card.getIntervalDays() * card.getEaseFactor().doubleValue());
        };
    }

    private static BigDecimal nextEaseFactor(BigDecimal easeFactor, int quality) {
        int missing = 5 - quality;
        double next = easeFactor.doubleValue() + 0.1 - missing * (0.08 + missing * 0.02);
        return BigDecimal.valueOf(Math.max(MIN_EASE_FACTOR, next)).setScale(2, RoundingMode.HALF_UP);
    }
}
