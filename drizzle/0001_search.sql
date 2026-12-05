-- Extensões para a busca inteligente (tolerante a acentos e erros de digitação).
-- No Supabase ambas já estão disponíveis (Database > Extensions).
CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS unaccent;
--> statement-breakpoint
-- Índice trigram no título acelera buscas por similaridade (ILIKE / similarity)
CREATE INDEX IF NOT EXISTS products_title_trgm_idx ON products USING gin (lower(title) gin_trgm_ops);
