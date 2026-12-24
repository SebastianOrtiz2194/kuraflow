package com.kuraflow.shared.events;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/** What others may show of a person, and where their day starts. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class ProfileChangedEvent {
    private UUID userId;
    private String displayName;
    private String avatarUrl;
    private String timezone;
    private Instant changedAt;
}
