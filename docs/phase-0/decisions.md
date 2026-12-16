# Decision Log

Format: `DR-###` + status. **Accepted** = binding for implementation; **Proposed** = needs operator confirmation; **Superseded** = replaced by a newer record.

## DR-001 — Modular monolith on Next.js App Router
**Status:** Accepted (carried from master plan).
Single Next.js deployable with service/repository layers; no microservices. Revisit only with concrete scale evidence.

## DR-002 — Postgres + Drizzle ORM, Supabase for auth/storage
**Status:** Accepted.
Drizzle 0.45 + drizzle-kit 0.31 (installed in Phase 0). Migrations in `src/db/migrations/`. Supabase Auth (phone OTP) with RLS; admin operations go through a service role on the server only. Self-hosted Postgres remains the fallback if Supabase is unavailable to the operator.

## DR-003 — Integer Rial storage, Toman display
**Status:** Accepted.
All monetary columns are `bigint` named `*_rial`. Display divides by 10 for Toman. No floats, no unit ambiguity.

## DR-004 — Rendering/caching model: Cache Components + PPR
**Status:** Accepted.
`cacheComponents` + `partialPrefetching` stay enabled. Catalog/content reads use `'use cache'` + tags; transactional data (cart/orders) streams behind `<Suspense>` without caching. See [nextjs-16-notes.md](./nextjs-16-notes.md).

## DR-005 — Typed routes enabled now
**Status:** Accepted.
`typedRoutes: true` in `next.config.ts`. Enforces valid `<Link>`/`redirect` targets at build. Forced fixing pre-existing dead links in Phase 0 (see Phase 0 README deviations).

## DR-006 — Background jobs: Workflow SDK, not pg-boss
**Status:** Accepted. **Supersedes** the master plan's pg-boss choice.
Next 16's documented durable-jobs path is the Workflow SDK (`'use workflow'`/`'use step'`). Self-hosted deployments use its **Postgres World** with a worker from `instrumentation.ts`; Vercel uses Vercel Workflow. Best-effort side effects (analytics events) use `after()`. No extra queue infrastructure.

## DR-007 — Search: Postgres native first
**Status:** Accepted.
`products.search_text` normalized (ZWNJ removed, ي→ی, ك→ک, diacritics stripped) at write time by the catalog service; `pg_trgm` GIN + `to_tsvector('simple')` GIN indexes (custom migration `0001_search_extensions.sql`). Scale path remains Typesense/MeiliSearch if Postgres search degrades.

## DR-008 — SEO: polymorphic `seo_meta` + unique per entity
**Status:** Accepted.
One row per (entity_type, entity_id) with a unique index; canonical/title/description/OG/robots/schema override in one place. Redirects table for 301/302/410 management.

## DR-009 — Provider abstractions: payments, SMS, messaging, AI
**Status:** Accepted (interfaces), **Proposed** (specific vendors — operator confirmation needed).
Contracts in [providers.md](./providers.md). First implementations target Zarinpal (payments), Kavenegar-class SMS, Telegram Bot API (messaging), OpenAI-compatible (AI). All behind adapters; credentials server-side only.

## DR-010 — Environments: local / staging / production
**Status:** Accepted.
Local dev against local Postgres (or Supabase dev project) + `.env.local`; staging shares production schema via the same migration pipeline; production with backups + retention. See [environment.md](./environment.md).

## DR-011 — CI gates: lint, typecheck, build
**Status:** Accepted.
GitHub Actions workflow `.github/workflows/ci.yml` runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build` on push/PR. Additional quality gates (tests, Lighthouse budgets) arrive in Phases 1/9.

## DR-012 — Schema scope for v1
**Status:** Accepted.
Phase 0 schema covers identity (profiles/roles/permissions), catalog (media, categories, brands, attributes, products, variants, attribute values, inventory, movements, images, relations, FAQs), SEO (seo_meta, redirects). Commerce/CMS/AI/Analytics/Messaging domains are designed in the master plan but their tables ship in their phases.

## Open questions (operator confirmations before go-live)

1. Payment gateway choice (Zarinpal proposed) — sandbox credentials.
2. SMS provider choice — API credentials.
3. Messaging: Telegram confirmed as primary? WhatsApp needed now or later?
4. AI provider reachable from the operator's network (OpenAI-compatible vs self-hosted model)?
5. Hosting: Vercel vs self-hosted VPS (decides Workflow World + cache handler details).
6. Currency display unit (Toman assumed).
