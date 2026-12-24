package com.kuraflow.gamification.repository;

import com.kuraflow.gamification.entity.DailyQuest;
import com.kuraflow.gamification.entity.QuestType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DailyQuestRepository extends JpaRepository<DailyQuest, UUID> {
    List<DailyQuest> findByUserIdAndQuestDate(UUID userId, LocalDate questDate);

    Optional<DailyQuest> findByUserIdAndId(UUID userId, UUID id);

    /** Does nothing when the learner already has this quest today. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO gamification_schema.daily_quests (user_id, quest_date, quest_type, title, target_count, xp_reward)
            VALUES (:userId, :day, :type, :title, :target, :xpReward)
            ON CONFLICT (user_id, quest_date, quest_type) DO NOTHING
            """)
    void createIfMissing(UUID userId, LocalDate day, String type, String title, int target, int xpReward);

    /** One statement, so two events at the same time both count. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE DailyQuest q
            SET q.currentCount = q.currentCount + :amount,
                q.isCompleted = CASE WHEN q.currentCount + :amount >= q.targetCount THEN TRUE ELSE FALSE END
            WHERE q.userId = :userId AND q.questDate = :day AND q.questType = :type AND q.isCompleted = FALSE
            """)
    void addProgress(UUID userId, LocalDate day, QuestType type, int amount);

    /** Returns 1 for the only request that may pay the reward. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE DailyQuest q SET q.isClaimed = TRUE
            WHERE q.id = :id AND q.userId = :userId AND q.isCompleted = TRUE AND q.isClaimed = FALSE
            """)
    int claim(UUID userId, UUID id);
}
