CREATE TABLE IF NOT EXISTS movies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  year INTEGER NOT NULL,
  language TEXT NOT NULL,
  director TEXT NOT NULL,
  youtube_id TEXT NOT NULL,
  youtube_url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  synopsis TEXT NOT NULL,
  source_label TEXT NOT NULL,
  added_by_name TEXT NOT NULL DEFAULT 'Community Member',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_movies_created_at ON movies(created_at DESC);
