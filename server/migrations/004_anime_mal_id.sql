ALTER TABLE anime_journal ADD COLUMN IF NOT EXISTS mal_id INTEGER CHECK (mal_id > 0);
ALTER TABLE anime_journal ADD COLUMN IF NOT EXISTS metadata_source_url TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX IF NOT EXISTS anime_journal_mal_id_unique ON anime_journal (mal_id) WHERE mal_id IS NOT NULL;
