package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.UserBadge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Repository
public interface UserBadgeRepository extends JpaRepository<UserBadge, UUID> {
    List<UserBadge> findByUserId(UUID userId);

    @Query("SELECT ub.badge.id FROM UserBadge ub WHERE ub.userId = :userId")
    Set<UUID> findBadgeIdsByUserId(UUID userId);
}
