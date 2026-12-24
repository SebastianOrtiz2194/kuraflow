-- How people sign in. Their names and everything else belong to user-service.
CREATE TABLE auth_schema.credentials (
    id              UUID PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255),
    auth_provider   VARCHAR(20) NOT NULL DEFAULT 'local',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messages that wait for Kafka.
CREATE TABLE auth_schema.outbox (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topic       VARCHAR(100) NOT NULL,
    message_key VARCHAR(100) NOT NULL,
    type        VARCHAR(200) NOT NULL,
    payload     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Both services used one table before. Take the accounts over, and leave no password behind.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'user_schema' AND table_name = 'users' AND column_name = 'password_hash') THEN
        INSERT INTO auth_schema.credentials (id, email, password_hash, auth_provider, created_at, updated_at)
        SELECT id, email, password_hash, COALESCE(auth_provider, 'local'), COALESCE(created_at, NOW()), COALESCE(updated_at, NOW())
        FROM user_schema.users;
        ALTER TABLE user_schema.users DROP COLUMN password_hash;
    END IF;
END $$;
