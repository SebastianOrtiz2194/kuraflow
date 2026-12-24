package com.kuraflow.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_settings", schema = "user_schema")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserSettings {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false)
    private String course;

    @Column(name = "daily_goal", nullable = false)
    private int dailyGoal;

    @Column(nullable = false)
    private boolean sounds;

    @Column(nullable = false)
    private String theme;

    @Column(name = "reminder_emails", nullable = false)
    private boolean reminderEmails;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;
}
