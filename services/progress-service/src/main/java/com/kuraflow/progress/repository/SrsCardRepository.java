package com.kuraflow.progress.repository;

import com.kuraflow.progress.entity.SrsCard;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SrsCardRepository extends JpaRepository<SrsCard, UUID> {
    List<SrsCard> findByUserIdAndNextReviewBeforeAndStatusNot(UUID userId, OffsetDateTime nextReview, String status);

    boolean existsByUserIdAndFlashcardId(UUID userId, UUID flashcardId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<SrsCard> findLockedByUserIdAndFlashcardId(UUID userId, UUID flashcardId);

    List<SrsCard> findByUserId(UUID userId);

    List<SrsCard> findByUserIdAndFlashcardIdIn(UUID userId, Collection<UUID> flashcardIds);

    long countByUserId(UUID userId);

    long countByUserIdAndStatus(UUID userId, String status);

    long countByUserIdAndNextReviewBefore(UUID userId, OffsetDateTime nextReview);

    long countByUserIdAndNextReviewBetween(UUID userId, OffsetDateTime start, OffsetDateTime end);
}
