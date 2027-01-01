-- Two pictures of the game for making its cover. Empty on submissions from before this was asked for.

ALTER TABLE submissions ADD COLUMN screenshot1_key TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN screenshot2_key TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN screenshot1_bytes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE submissions ADD COLUMN screenshot2_bytes INTEGER NOT NULL DEFAULT 0;
