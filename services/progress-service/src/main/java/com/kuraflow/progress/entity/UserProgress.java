package com.kuraflow.progress.entity;

import jakarta.annotation.Nullable;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_progress", schema = "progress_schema")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "lesson_id", nullable = false)
    private UUID lessonId;

    @Column(length = 20)
    @Builder.Default
    private String status = "NOT_STARTED";

    @Column(precision = 5, scale = 2)
    @Nullable
    private BigDecimal score;

    @Builder.Default
    private Integer attempts = 0;

    @Column(name = "xp_earned")
    @Builder.Default
    private Integer xpEarned = 0;

    @Column(name = "started_at")
    @Nullable
    private OffsetDateTime startedAt;

    @Column(name = "completed_at")
    @Nullable
    private OffsetDateTime completedAt;

    @UpdateTimestamp
    @Column(name = "last_accessed")
    @Nullable
    private OffsetDateTime lastAccessed;
}
