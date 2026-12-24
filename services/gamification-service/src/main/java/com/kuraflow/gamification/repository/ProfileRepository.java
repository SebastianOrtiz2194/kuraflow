package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.Profile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.UUID;

public interface ProfileRepository extends JpaRepository<Profile, UUID> {

    /** An older message that comes late changes nothing. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO gamification_schema.profiles (user_id, display_name, avatar_url, timezone, changed_at)
            VALUES (:userId, :displayName, :avatarUrl, :timezone, :changedAt)
            ON CONFLICT (user_id) DO UPDATE SET display_name = EXCLUDED.display_name, avatar_url = EXCLUDED.avatar_url,
                timezone = EXCLUDED.timezone, changed_at = EXCLUDED.changed_at
            WHERE profiles.changed_at < EXCLUDED.changed_at
            """)
    void store(UUID userId, String displayName, String avatarUrl, String timezone, Instant changedAt);
}
