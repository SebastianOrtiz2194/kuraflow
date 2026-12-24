package com.kuraflow.progress.repository;

import com.kuraflow.progress.dto.CardStages;
import com.kuraflow.progress.entity.SrsCard;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SrsCardRepository extends JpaRepository<SrsCard, UUID> {
    List<SrsCard> findByUserIdAndNextReviewLessThanEqualOrderByNextReview(UUID userId, OffsetDateTime now);

    boolean existsByUserIdAndFlashcardId(UUID userId, UUID flashcardId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<SrsCard> findLockedByUserIdAndFlashcardId(UUID userId, UUID flashcardId);

    List<SrsCard> findByUserIdAndFlashcardIdIn(UUID userId, Collection<UUID> flashcardIds);

    long countByUserIdAndIntervalDaysGreaterThan(UUID userId, int days);

    long countByUserIdAndNextReviewLessThanEqual(UUID userId, OffsetDateTime time);

    @Query("""
            SELECT new com.kuraflow.progress.dto.CardStages(
                COUNT(c) FILTER (WHERE c.intervalDays <= :familiarAfter),
                COUNT(c) FILTER (WHERE c.intervalDays > :familiarAfter AND c.intervalDays <= :knownAfter),
                COUNT(c) FILTER (WHERE c.intervalDays > :knownAfter))
            FROM SrsCard c WHERE c.userId = :userId
            """)
    CardStages countStages(UUID userId, int familiarAfter, int knownAfter);
}
