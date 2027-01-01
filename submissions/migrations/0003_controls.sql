-- What a game is played with, as in catalog/games.json.
-- Empty on submissions from before this was asked for.

ALTER TABLE submissions ADD COLUMN controls TEXT NOT NULL DEFAULT '[]';
-- Whether phones have to be held sideways
ALTER TABLE submissions ADD COLUMN landscape INTEGER NOT NULL DEFAULT 0;
