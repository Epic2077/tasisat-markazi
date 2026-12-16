# Phase 0 — Discovery & Architecture

Status: **In progress** (started 2026-12-16). This folder holds the living Phase 0 artifacts; the master plan lives in [../master-plan.md](../master-plan.md).

## Artifacts

| File | Purpose |
|---|---|
| [nextjs-16-notes.md](./nextjs-16-notes.md) | Findings from the version-matched docs bundled in `node_modules/next/dist/docs/` (Next.js 16.5.1): rendering model, caching, data fetching, auth, route handlers, jobs. **Read this before writing framework code.** |
| [decisions.md](./decisions.md) | Decision records (DR-xxx) with status and rationale. Supersedes the master plan where noted. |
| [database-v1.md](./database-v1.md) | Schema v1 summary (identity, catalog, SEO), migration usage, search index strategy, pgvector spike status. |
| [providers.md](./providers.md) | Provider shortlists (payment, SMS, messaging, AI, storage) + adapter contracts + sandbox status. |
| [environment.md](./environment.md) | Environment variables, dev/staging/prod design, CI description. |

## Phase 0 tasks vs. status

| Task (from master plan) | Status |
|---|---|
| Read bundled Next.js docs; record decisions | ✅ Done ([nextjs-16-notes.md](./nextjs-16-notes.md), [decisions.md](./decisions.md)) |
| DB schema v1 (Drizzle) for catalog + seo_meta + profiles/roles | ✅ Done — 22 tables, 2 journaled migrations in `src/db/migrations/` ([database-v1.md](./database-v1.md)) |
| Supabase Auth + RLS spike | ⏳ Contract documented ([providers.md](./providers.md)); live spike blocked on Supabase project credentials |
| Payment + SMS provider sandbox spikes | ⏳ Adapter contracts written ([providers.md](./providers.md)); live sandbox blocked on merchant/provider credentials |
| pgvector retrieval spike | ⏳ Design + SQL written ([database-v1.md](./database-v1.md)); live run blocked on Docker daemon / Postgres |
| Environment design + CI | ✅ Done ([environment.md](./environment.md), `.env.example`, `.github/workflows/ci.yml`) |
| Decision log | ✅ Done ([decisions.md](./decisions.md)) |

## Phase 0 deviations from the master plan (recorded here deliberately)

1. **Background jobs:** the bundled Next 16 docs recommend the **Workflow SDK** (`'use workflow'` / `'use step'`, Postgres World for self-hosting) over an external queue. The master plan's `pg-boss` choice is superseded — see DR-006.
2. **Dead links fixed early:** enabling `typedRoutes` made the pre-existing dead links (`/docs`, `/offers`×3) hard build errors. Five placeholder pages (`/products`, `/offers`, `/blog`, `/about`, `/contact`) and real category nav entries were added so CI can be green from day one. These pages are explicitly Phase 1/2 stubs, not production features.
3. **`typedRoutes: true`** enabled now (stable in Next 16) so all future `<Link>`/`redirect` changes are compile-checked.

## Acceptance criteria for Phase 0 completion

- [x] Any dev can follow the plan (master plan + this folder).
- [ ] No unresolved architecture questions (open items: operator confirmations listed in [decisions.md](./decisions.md#open-questions)).
- [x] CI (lint + typecheck + build) green locally and as a workflow.
