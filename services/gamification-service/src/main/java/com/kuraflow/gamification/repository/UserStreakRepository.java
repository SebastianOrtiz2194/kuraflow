package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.UserStreak;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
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


    /** The date is the one where the learner is. One statement, so it can't undo a change that another request makes at the same time. */
    @Modifying(clearAutomatically = true)
    @Query(nativeQuery = true, value = """
            UPDATE gamification_schema.user_streaks s SET current_streak = 0
            WHERE s.current_streak > 0 AND s.streak_freezes < CAST(CAST(:now AS timestamptz) AT TIME ZONE COALESCE(
                (SELECT p.timezone FROM gamification_schema.profiles p WHERE p.user_id = s.user_id), 'UTC') AS date) - s.last_activity - 1
            """)
    int endStreaksWithoutFreezes(Instant now);

    interface EndingStreak {
        UUID getUserId();

        int getCurrentStreak();
    }

    /** Where it is this hour of the evening now, the streaks that end at midnight: no study today, and no freeze for it. */
    @Query(nativeQuery = true, value = """
            SELECT user_id AS "userId", current_streak AS "currentStreak" FROM (
                SELECT s.user_id, s.current_streak, s.streak_freezes, s.last_activity,
                       CAST(:now AS timestamptz) AT TIME ZONE COALESCE(p.timezone, 'UTC') AS local_time
                FROM gamification_schema.user_streaks s LEFT JOIN gamification_schema.profiles p ON p.user_id = s.user_id
                WHERE s.current_streak > 0
            ) AS streaks
            WHERE EXTRACT(HOUR FROM local_time) = :hour AND CAST(local_time AS date) - last_activity = streak_freezes + 1
            """)
    List<EndingStreak> findEndingToday(Instant now, int hour);

    @Query("SELECT new com.kuraflow.gamification.repository.XpEntryRepository$Score(s.userId, CAST(s.totalXp AS long)) FROM UserStreak s WHERE s.totalXp > 0")
    List<XpEntryRepository.Score> findAllScores();
}
