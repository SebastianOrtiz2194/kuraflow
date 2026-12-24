package com.kuraflow.gamification.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

/** A copy of what user-service says about a person. */
@Entity
@Table(name = "profiles", schema = "gamification_schema")
@Getter
@NoArgsConstructor
public class Profile {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(nullable = false)
    private String timezone;

    @Column(name = "changed_at", nullable = false)
    private Instant changedAt;
}
