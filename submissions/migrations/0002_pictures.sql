-- A cover for the game's box, and two pictures of the game to make one from.
-- Empty on submissions from before these were asked for.

ALTER TABLE submissions ADD COLUMN cover_key TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN cover_bytes INTEGER NOT NULL DEFAULT 0;
-- Whether the reviewer wants the sent cover on the box
ALTER TABLE submissions ADD COLUMN use_cover INTEGER NOT NULL DEFAULT 1;
ALTER TABLE submissions ADD COLUMN screenshot1_key TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN screenshot1_bytes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE submissions ADD COLUMN screenshot2_key TEXT NOT NULL DEFAULT '';
ALTER TABLE submissions ADD COLUMN screenshot2_bytes INTEGER NOT NULL DEFAULT 0;
