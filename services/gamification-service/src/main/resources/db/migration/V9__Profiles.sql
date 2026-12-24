-- A copy of what user-service says about people, so their names and their midnight are here.
CREATE TABLE gamification_schema.profiles (
    user_id         UUID PRIMARY KEY,
    display_name    VARCHAR(100) NOT NULL,
    avatar_url      VARCHAR(500),
    timezone        VARCHAR(50) NOT NULL DEFAULT 'UTC',
    changed_at      TIMESTAMPTZ NOT NULL
);
