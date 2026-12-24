package com.kuraflow.user.repository;

import com.kuraflow.user.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    List<Notification> findTop30ByUserIdOrderByCreatedAtDesc(UUID userId);

    long countByUserIdAndReadAtIsNull(UUID userId);

    /** Returns 0 when the learner already has it. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO user_schema.notifications (user_id, type, subject, title, body)
            VALUES (:userId, :type, :subject, :title, :body) ON CONFLICT (user_id, type, subject) DO NOTHING
            """)
    int createIfMissing(UUID userId, String type, String subject, String title, String body);

    @Modifying
    @Query(nativeQuery = true, value = "UPDATE user_schema.notifications SET read_at = NOW() WHERE user_id = :userId AND read_at IS NULL")
    void markAllRead(UUID userId);
}
