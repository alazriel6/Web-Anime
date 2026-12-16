-- A separate journal preserves the original anime table and all existing catalog data.
CREATE TABLE IF NOT EXISTS anime_journal (
  anime_id INTEGER PRIMARY KEY REFERENCES anime(id) ON DELETE CASCADE,
  watch_status TEXT NOT NULL DEFAULT 'untracked',
  watched_episodes INTEGER NOT NULL DEFAULT 0,
  synopsis TEXT NOT NULL DEFAULT '',
  jacob_review TEXT NOT NULL DEFAULT '',
  review_spoiler BOOLEAN NOT NULL DEFAULT FALSE,
  studio TEXT NOT NULL DEFAULT '',
  anime_type TEXT NOT NULL DEFAULT '',
  duration_minutes INTEGER,
  trailer_url TEXT NOT NULL DEFAULT '',
  CONSTRAINT anime_journal_valid CHECK (
    watch_status IN ('untracked', 'plan_to_watch', 'watching', 'completed', 'on_hold', 'dropped')
    AND watched_episodes >= 0
    AND (watch_status NOT IN ('untracked', 'plan_to_watch') OR watched_episodes = 0)
    AND anime_type IN ('', 'TV', 'Movie', 'OVA', 'ONA', 'Special')
    AND (duration_minutes IS NULL OR duration_minutes BETWEEN 1 AND 600)
  )
);
