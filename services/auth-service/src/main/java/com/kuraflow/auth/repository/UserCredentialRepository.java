package com.kuraflow.auth.repository;

import com.kuraflow.auth.entity.UserCredential;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserCredentialRepository extends JpaRepository<UserCredential, UUID> {
    Optional<UserCredential> findByEmail(String email);
    boolean existsByEmail(String email);

    // user-service writes to the same row, so this must not save the whole entity.
    @Modifying
    @Transactional
    @Query("update UserCredential u set u.passwordHash = :passwordHash, u.updatedAt = :now where u.id = :id")
    int updatePasswordHash(UUID id, String passwordHash, OffsetDateTime now);
}
