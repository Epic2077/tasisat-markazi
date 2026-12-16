# Database v1 (Phase 0)

## Summary

Schema files in [src/db/schema/](../../../src/db/schema/): `identity.ts`, `catalog.ts`, `seo.ts`, barrel `index.ts`. Drizzle config in [drizzle.config.ts](../../../drizzle.config.ts). Generated migrations in [src/db/migrations/](../../../src/db/migrations/).

- **22 tables** across three domains (identity, catalog, SEO).
- `0000_flat_lethal_legion.sql` — schema snapshot.
- `0001_search_extensions.sql` — custom: `pg_trgm` extension + GIN trigram index and `to_tsvector('simple')` GIN index on `products.search_text`.

## Domain coverage

| Domain | Tables |
|---|---|
| Identity | `profiles` (mirrors `auth.users`), `roles`, `permissions`, `role_permissions`, `staff_roles` |
| Catalog | `media_assets`, `categories` (self-nested), `brands`, `attributes`, `attribute_options`, `category_attributes`, `products`, `product_variants`, `product_attribute_values`, `product_categories`, `product_images`, `product_relations`, `product_faqs`, `inventory`, `inventory_movements` |
| SEO | `seo_meta` (polymorphic), `redirects` |

## Conventions

- UUID PKs (`gen_random_uuid()` via `.defaultRandom()`), `timestamptz`.
- Money: integer **Rial** (`bigint` mode number) — `price_rial`, `compare_at_rial`.
- Soft delete: `deleted_at` on categories/brands/products.
- Enum types via `pgEnum` (catalog_status, attribute_type, relation_type, inventory_movement_type, seo_entity_type, redirect_status).
- Natural join tables use composite primary keys (`primaryKey({columns})` in the table callback).
- `categories.parent_id` self-FK declared via the table callback (`foreignKey({...}).onDelete("set null")`).

## Usage

```powershell
$env:DATABASE_URL = "postgres://postgres:postgres@localhost:5432/tasisat"
npm run db:generate   # after schema edits
npm run db:migrate    # apply to a live DB
npm run db:studio     # local data browser
```

## Search index strategy (DR-007)

`products.search_text` is maintained by the catalog service at write time:
`normalize(text)`: remove ZWNJ (`\u200c`), map ي/ك→ی/ک, strip diacritics, lowercase.
Queries use `ILIKE '%q%'` (trigram-accelerated) for autocomplete and
`to_tsvector('simple', search_text) @@ plainto_tsquery('simple', q)` for ranked search.

## pgvector spike — status: design ready, live run blocked

Design (Phase 7 delivery): `knowledge_chunks` table with `embedding vector(1536)` +
HNSW index, populated by a re-index workflow on publish/unpublish; retrieval filters
by `source_entity_type/status` and re-ranks with live price/stock lookups.

Live spike requires a running Postgres with pgvector. The local Docker daemon is not
running in this environment, and no `psql` binary is installed, so the spike could not
be executed. Unblock by: `docker run -d --name pg16 -e POSTGRES_PASSWORD=postgres -p
5432:5432 pgvector/pgvector:pg16`, then `npm run db:migrate` and run the seed+query
script from Phase 1.
