package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.UserStreak;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserStreakRepository extends JpaRepository<UserStreak, UUID> {
    Optional<UserStreak> findByUserId(UUID userId);
    List<UserStreak> findByCurrentStreakGreaterThanAndLastActivityBefore(int currentStreak, LocalDate day);
    List<UserStreak> findAllByUserIdIn(Collection<UUID> userIds);
}
