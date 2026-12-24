package com.kuraflow.user.repository;

import com.kuraflow.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByDisplayNameContainingIgnoreCase(String displayName);

    /** Returns 0 when the learner already got this reminder. */
    @Transactional
    @Modifying
    @Query(nativeQuery = true, value = """
            UPDATE user_schema.users SET reminded_at = :at WHERE id = :userId AND (reminded_at IS NULL OR reminded_at < :at)
            """)
    int markReminded(UUID userId, Instant at);
}
