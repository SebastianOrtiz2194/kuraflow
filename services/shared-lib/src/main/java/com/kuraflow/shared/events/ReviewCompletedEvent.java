package com.kuraflow.shared.events;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class ReviewCompletedEvent {
    private UUID userId;
    private UUID cardId;
    private Integer quality;
    private int xpAwarded;
    /** How many cards the learner knows well. Only counted when this card is one of them. */
    private long knownCards;
    private Instant timestamp;
}
