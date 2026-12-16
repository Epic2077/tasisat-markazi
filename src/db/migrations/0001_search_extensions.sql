-- Custom SQL migration file, put your code below! --

-- Persian-aware search support. pg_trgm powers fuzzy/partial matching on the
-- normalized `products.search_text` column (ZWNJ removed, ي→ی, ك→ک,
-- diacritics stripped at write time by the catalog service).
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS products_search_text_trgm_idx
  ON products USING gin (search_text gin_trgm_ops);

-- Normalized Persian full-text search for ranking later phases.
CREATE INDEX IF NOT EXISTS products_search_text_fts_idx
  ON products USING gin (to_tsvector('simple', coalesce(search_text, '')));