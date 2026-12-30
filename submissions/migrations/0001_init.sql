-- Games sent in through the submit page. Clips and pictures are in KV, under the *_key columns.

CREATE TABLE submissions (
  id TEXT PRIMARY KEY,
  -- uploading until the clip arrives, then pending, published or rejected
  status TEXT NOT NULL DEFAULT 'uploading',
  upload_token TEXT NOT NULL,
  game_url TEXT NOT NULL,
  social_url TEXT NOT NULL,
  video_key TEXT NOT NULL DEFAULT '',
  avatar_key TEXT NOT NULL DEFAULT '',
  -- What the KV files add up to, so uploads stop before storage runs out
  video_bytes INTEGER NOT NULL DEFAULT 0,
  avatar_bytes INTEGER NOT NULL DEFAULT 0,
  thumbnail_bytes INTEGER NOT NULL DEFAULT 0,
  -- Filled in from the game's own page, then edited during review
  slug TEXT UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'arcade',
  more_categories TEXT NOT NULL DEFAULT '[]',
  thumbnail_url TEXT NOT NULL DEFAULT '',
  thumbnail_key TEXT NOT NULL DEFAULT '',
  handle TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  published_at INTEGER
);

CREATE INDEX idx_submissions_status ON submissions(status, created_at);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  expires_at INTEGER NOT NULL
);

CREATE INDEX idx_rate_limits_expiry ON rate_limits(expires_at);
