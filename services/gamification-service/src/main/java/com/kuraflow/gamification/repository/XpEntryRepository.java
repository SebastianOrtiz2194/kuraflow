package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.XpEntry;
import com.kuraflow.gamification.entity.XpReason;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface XpEntryRepository extends JpaRepository<XpEntry, Long> {

    record Score(UUID userId, long xp) {}

    interface StudyDay {
        LocalDate getDay();

        int getThings();

        int getXp();
    }

    /** Returns 0 when this already counted. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO gamification_schema.xp_entries (user_id, amount, reason, source, created_at)
            VALUES (:userId, :amount, :reason, :source, :at) ON CONFLICT (user_id, reason, source) DO NOTHING
            """)
    int addOnce(UUID userId, int amount, String reason, String source, Instant at);

    /** As many entries as things that somebody did on an old day. The first one has all the XP. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO gamification_schema.xp_entries (user_id, amount, reason, source, created_at)
            SELECT CAST(:userId AS uuid), CASE WHEN n = 1 THEN CAST(:xp AS int) ELSE 0 END, 'EARLIER',
                   CAST(:source AS text) || '/' || n, CAST(:at AS timestamptz)
            FROM generate_series(1, CAST(:things AS int)) AS n
            """)
    void addOldDay(UUID userId, int things, int xp, String source, Instant at);

    List<XpEntry> findTop20ByUserIdAndReasonInOrderByCreatedAtDescIdDesc(UUID userId, Collection<XpReason> reasons);

    /** A freeze costs XP, but it doesn't take away what somebody earned. */
    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM XpEntry e WHERE e.userId = :userId AND e.amount > 0 AND e.createdAt >= :since AND e.reason <> BEFORE")
    long earnedSince(UUID userId, Instant since);

    @Query("""
            SELECT new com.kuraflow.gamification.repository.XpEntryRepository$Score(e.userId, SUM(e.amount))
            FROM XpEntry e WHERE e.amount > 0 AND e.createdAt >= :since AND e.reason <> BEFORE GROUP BY e.userId
            """)
    List<Score> scoresSince(Instant since);

    @Query(nativeQuery = true, value = """
            SELECT CAST(created_at AT TIME ZONE :zone AS date) AS day, COUNT(*) AS things, SUM(amount) AS xp
            FROM gamification_schema.xp_entries
            WHERE user_id = :userId AND created_at >= :since AND reason IN (:reasons) GROUP BY day
            """)
    List<StudyDay> studyDays(UUID userId, String zone, Instant since, Collection<String> reasons);
}
