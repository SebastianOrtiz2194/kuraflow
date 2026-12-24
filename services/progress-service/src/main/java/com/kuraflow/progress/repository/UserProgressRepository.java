package com.kuraflow.progress.repository;

import com.kuraflow.progress.entity.UserProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Repository
public interface UserProgressRepository extends JpaRepository<UserProgress, UUID> {
    Optional<UserProgress> findByUserIdAndLessonId(UUID userId, UUID lessonId);
    List<UserProgress> findByUserId(UUID userId);

    @Query("SELECT p.lessonId FROM UserProgress p WHERE p.userId = :userId AND p.status = 'COMPLETED' AND p.lessonId IN :lessonIds")
    Set<UUID> findCompleted(UUID userId, Collection<UUID> lessonIds);
}
