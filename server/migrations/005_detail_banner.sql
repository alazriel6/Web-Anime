ALTER TABLE anime_journal
  ADD COLUMN IF NOT EXISTS detail_banner_image TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS detail_banner_position_x NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (detail_banner_position_x BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS detail_banner_position_y NUMERIC(5,2) NOT NULL DEFAULT 50 CHECK (detail_banner_position_y BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS detail_banner_zoom NUMERIC(3,2) NOT NULL DEFAULT 1 CHECK (detail_banner_zoom BETWEEN 1 AND 2);
