-- Mature cards come back for review too, so the index can't leave them out.
DROP INDEX IF EXISTS idx_srs_due;
CREATE INDEX idx_srs_due ON srs_cards(user_id, next_review);
