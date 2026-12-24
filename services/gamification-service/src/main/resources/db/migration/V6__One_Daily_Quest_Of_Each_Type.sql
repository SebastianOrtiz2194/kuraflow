-- Two requests at the same time could create the quests of a day twice. Keep the one with the most progress.
DELETE FROM gamification_schema.daily_quests
WHERE id IN (
    SELECT id FROM (
        SELECT id, ROW_NUMBER() OVER (
            PARTITION BY user_id, quest_date, quest_type
            ORDER BY is_claimed DESC, is_completed DESC, current_count DESC, id
        ) AS place
        FROM gamification_schema.daily_quests
    ) AS ranked
    WHERE place > 1
);

ALTER TABLE gamification_schema.daily_quests
    ADD CONSTRAINT uq_daily_quests_user_date_type UNIQUE (user_id, quest_date, quest_type);

-- The constraint has an index that starts with the same columns.
DROP INDEX gamification_schema.idx_daily_quests_user_date;
