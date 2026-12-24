-- Every change of a learner's XP, and why. The total in user_streaks is the sum of these.
CREATE TABLE gamification_schema.xp_entries (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     UUID NOT NULL,
    amount      INT NOT NULL,
    reason      VARCHAR(20) NOT NULL,
    -- What gave it, like the lesson and its time, so the same thing never counts twice.
    source      VARCHAR(120) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, reason, source)
);

CREATE INDEX idx_xp_entries_user_time ON gamification_schema.xp_entries(user_id, created_at DESC);
CREATE INDEX idx_xp_entries_time ON gamification_schema.xp_entries(created_at);

INSERT INTO gamification_schema.xp_entries (user_id, amount, reason, source, created_at)
SELECT user_id, total_xp, 'BEFORE', 'total', COALESCE(updated_at, NOW()) FROM gamification_schema.user_streaks WHERE total_xp > 0;

-- Messages that wait for Kafka.
CREATE TABLE gamification_schema.outbox (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topic       VARCHAR(100) NOT NULL,
    message_key VARCHAR(100) NOT NULL,
    type        VARCHAR(200) NOT NULL,
    payload     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
