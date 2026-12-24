-- The time of the last streak reminder. Kafka can bring the same one twice.
ALTER TABLE user_schema.users ADD COLUMN reminded_at TIMESTAMPTZ;
