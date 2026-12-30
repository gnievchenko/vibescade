-- Plays and upvotes for the linked games in catalog/games.json

CREATE TABLE plays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_plays_dedup ON plays(slug, visitor_hash, created_at);
CREATE INDEX idx_plays_recent ON plays(created_at, slug);

CREATE TABLE upvotes (
  slug TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (slug, visitor_hash)
);

CREATE INDEX idx_upvotes_recent ON upvotes(created_at, slug);

-- Running totals, kept by the triggers below so reading them stays cheap
CREATE TABLE totals (
  slug TEXT PRIMARY KEY,
  plays INTEGER NOT NULL DEFAULT 0,
  upvotes INTEGER NOT NULL DEFAULT 0
);

CREATE TRIGGER count_play AFTER INSERT ON plays BEGIN
  INSERT INTO totals (slug, plays) VALUES (NEW.slug, 1)
  ON CONFLICT (slug) DO UPDATE SET plays = plays + 1;
END;

CREATE TRIGGER count_upvote AFTER INSERT ON upvotes BEGIN
  INSERT INTO totals (slug, upvotes) VALUES (NEW.slug, 1)
  ON CONFLICT (slug) DO UPDATE SET upvotes = upvotes + 1;
END;

CREATE TRIGGER uncount_upvote AFTER DELETE ON upvotes BEGIN
  UPDATE totals SET upvotes = upvotes - 1 WHERE slug = OLD.slug;
END;

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  expires_at INTEGER NOT NULL
);

CREATE INDEX idx_rate_limits_expiry ON rate_limits(expires_at);
