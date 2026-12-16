# Environment & CI Design (Phase 0)

## Environments

| Env | Purpose | Data |
|---|---|---|
| `local` | per-developer | local Postgres (or dev Supabase project), `.env.local` |
| `staging` | pre-release verification | shared Postgres, same migration pipeline as prod, test payment/sms sandboxes |
| `production` | live | Postgres with backups + retention; real providers; secrets in platform secret store |

Rules: migrations always run through `npm run db:migrate` (never hand-edited SQL
except journaled custom migrations); staging runs the same build as prod; secrets
never in the repo (`.env*` gitignored — `.env.example` documents the contract).

## Environment variables

Full list in [.env.example](../../../.env.example). Highlights:

- `DATABASE_URL` — Postgres (local, Supabase, or self-hosted).
- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — public-only values.
- `SUPABASE_SERVICE_ROLE_KEY` — **server-only**; never imported in client code.
- `NEXT_PUBLIC_SITE_URL` — canonical origin for sitemaps/canonical URLs.
- `TELEGRAM_BOT_TOKEN` / `TELEGRAM_BOT_WEBHOOK_SECRET` — messaging bridge (Phase 7).
- `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` / `AI_EMBEDDING_MODEL` — server-side only (Phase 6).
- `WORKFLOW_TARGET_WORLD` — Workflow SDK world selection (DR-006).

## CI

`.github/workflows/ci.yml` — on push to `main` and PRs: `npm ci` → `npm run lint` →
`npm run typecheck` → `npm run build`, Node 22, 15-minute timeout, concurrency
cancellation. `NEXT_TELEMETRY_DISABLED=1` in CI.

Local equivalent before pushing:

```powershell
npm run lint
npm run typecheck
npm run build
```

## Known Phase 0 caveats

- `npm audit` reports 4 moderate-severity advisories in the dev-tooling tree
  (drizzle-kit's deprecated esbuild-kit transitive deps). Dev-only, not shipped to
  the browser; watch for a drizzle-kit upgrade.
- ESLint prints pre-existing peer-range warnings for eslint-config-next plugins
  (eslint 10 vs plugin peer ranges). Cosmetic; does not affect the gate.
