CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(20) NOT NULL,
    -- The code of the badge, or the id of the person who follows.
    subject     VARCHAR(100) NOT NULL,
    title       VARCHAR(200) NOT NULL,
    body        VARCHAR(500) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at     TIMESTAMPTZ,
    -- An event can arrive twice, and somebody can follow, stop and follow again.
    UNIQUE (user_id, type, subject)
);

CREATE INDEX idx_notifications_user_time ON notifications(user_id, created_at DESC);

CREATE TABLE user_settings (
    user_id         UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    course          VARCHAR(5) NOT NULL,
    daily_goal      INT NOT NULL,
    sounds          BOOLEAN NOT NULL,
    theme           VARCHAR(10) NOT NULL,
    reminder_emails BOOLEAN NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
