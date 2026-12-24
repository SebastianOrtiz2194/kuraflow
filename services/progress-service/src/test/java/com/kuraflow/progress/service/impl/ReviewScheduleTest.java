package com.kuraflow.progress.service.impl;

import com.kuraflow.progress.entity.SrsCard;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class ReviewScheduleTest {

    private static final OffsetDateTime NOW = OffsetDateTime.parse("2026-03-10T09:00:00Z");

    @ParameterizedTest(name = "{0} reviews, {1} days, rating {2}: comes back in {3} days")
    @CsvSource({
            "0,  0, 3,  1",
            "0,  0, 5,  1",
            "1,  1, 3,  6",
            "2,  6, 4, 15",
            "3, 15, 5, 38",
            "3, 15, 1,  1",
    })
    void followsSm2(int repetitions, int intervalDays, int quality, int expectedDays) {
        ReviewSchedule schedule = ReviewSchedule.after(card(repetitions, intervalDays, NOW), quality, NOW);

        assertThat(schedule.intervalDays()).isEqualTo(expectedDays);
        assertThat(schedule.nextReview()).isEqualTo(NOW.plusDays(expectedDays));
        assertThat(schedule.daysFrom(NOW)).isEqualTo(expectedDays);
    }

    @Test
    @DisplayName("Remembering a card before its date keeps the date")
    void earlyReviewKeepsTheDate() {
        SrsCard card = card(2, 6, NOW.plusDays(3).minusHours(2));

        ReviewSchedule schedule = ReviewSchedule.after(card, 5, NOW);

        assertThat(schedule).isEqualTo(new ReviewSchedule(2, 6, card.getEaseFactor(), card.getNextReview()));
        assertThat(schedule.daysFrom(NOW)).isEqualTo(3);
    }

    @Test
    @DisplayName("Forgetting a card before its date brings it back tomorrow")
    void earlyLapseStartsAgain() {
        ReviewSchedule schedule = ReviewSchedule.after(card(2, 6, NOW.plusDays(3)), 1, NOW);

        assertThat(schedule.repetitions()).isZero();
        assertThat(schedule.nextReview()).isEqualTo(NOW.plusDays(1));
    }

    @Test
    @DisplayName("Hard cards never go under the lowest ease")
    void easeHasAFloor() {
        SrsCard card = card(2, 6, NOW);
        card.setEaseFactor(new BigDecimal("1.35"));

        assertThat(ReviewSchedule.after(card, 0, NOW).easeFactor()).isEqualByComparingTo("1.30");
    }

    private static SrsCard card(int repetitions, int intervalDays, OffsetDateTime nextReview) {
        return SrsCard.builder().repetitions(repetitions).intervalDays(intervalDays).nextReview(nextReview).build();
    }
}
