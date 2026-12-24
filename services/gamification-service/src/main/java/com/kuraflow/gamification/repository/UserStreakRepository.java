package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.UserStreak;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserStreakRepository extends JpaRepository<UserStreak, UUID> {
    Optional<UserStreak> findByUserId(UUID userId);

    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO gamification_schema.user_streaks (user_id) VALUES (:userId) ON CONFLICT (user_id) DO NOTHING
            """)
    void createIfMissing(UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM UserStreak s WHERE s.userId = :userId")
    UserStreak findAndLock(UUID userId);

    /** For changes: the row is locked until the transaction ends, so two changes at the same time both count. */
    default UserStreak lockFor(UUID userId) {
        createIfMissing(userId);
        return findAndLock(userId);
    }


    /** One statement, so it can't undo a change that another request makes at the same time. */
    @Modifying(clearAutomatically = true)
    @Query(nativeQuery = true, value = """
            UPDATE gamification_schema.user_streaks SET current_streak = 0
            WHERE current_streak > 0 AND CAST(:today AS date) - last_activity - 1 > streak_freezes
            """)
    int endStreaksWithoutFreezes(LocalDate today);

    @Query("SELECT new com.kuraflow.gamification.repository.XpEntryRepository$Score(s.userId, CAST(s.totalXp AS long)) FROM UserStreak s WHERE s.totalXp > 0")
    List<XpEntryRepository.Score> findAllScores();

    List<UserStreak> findAllByUserIdIn(Collection<UUID> userIds);
}
