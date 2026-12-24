-- Passwords belong to auth-service. It takes them over when it starts, and then removes the column itself.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'user_schema' AND table_name = 'users' AND column_name = 'password_hash') THEN
        IF NOT EXISTS (SELECT 1 FROM user_schema.users WHERE password_hash IS NOT NULL) THEN
            ALTER TABLE user_schema.users DROP COLUMN password_hash;
        END IF;
    END IF;
END $$;

-- Messages that wait for Kafka.
CREATE TABLE user_schema.outbox (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topic       VARCHAR(100) NOT NULL,
    message_key VARCHAR(100) NOT NULL,
    type        VARCHAR(200) NOT NULL,
    payload     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Everybody who is here already.
INSERT INTO user_schema.outbox (topic, message_key, type, payload)
SELECT 'user.profile-changed', id, 'profileChanged', json_build_object(
    'userId', id, 'displayName', display_name, 'avatarUrl', avatar_url, 'timezone', COALESCE(timezone, 'UTC'),
    'changedAt', to_char(COALESCE(updated_at, NOW()) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
FROM user_schema.users;
