# Next.js 16 Notes (version-matched, from `node_modules/next/dist/docs/`)

Next.js **16.5.1**, React 19.3.1, Turbopack default. These notes were taken from the docs bundled with the installed version (read 2026-12-16). They are binding for implementation phases.

## Rendering model: Cache Components + Partial Prerendering (PPR)

- This repo runs with `cacheComponents: true` and `partialPrefetching: true` (both already set in `next.config.ts`). **Every route must produce a static shell.**
- Build-time behavior per component:
  - `use cache` result → cached and included in the static shell (if its lifetime isn't too short).
  - `<Suspense>` → fallback UI in the static shell; content streams at request time.
  - Pure/static work → prerendered automatically.
  - `Math.random()` / `Date.now()` / `crypto.randomUUID()` → must be handled: either `await connection()` (+ `<Suspense>`) for per-request values, or `use cache` to share one value. Dev overlay surfaces `blocking-prerender-*` insights.
- Uncached async I/O (DB queries, fetches) and runtime APIs (`cookies()`, `headers()`, `searchParams`, `params`) **must** sit behind `<Suspense>` or inside `use cache`; otherwise the route can't prerender (build/dev error).
- Bots and crawlers receive fully rendered HTML (not a streamed shell) — good for SEO. Data sources used at build prerender must also exist at request time or bots get 500s.
- `cacheComponents` also applies to **GET Route Handlers**: they prerender at build unless they touch uncached/runtime data. `dynamic = 'force-static'` is **not supported** with Cache Components.
- `connection()` opts into dynamic rendering without reading a runtime API; `io()` is preferred for excluding content from the static shell and also works inside `use cache`. `unstable_noStore` is replaced by `connection()`.

## Caching & revalidation

- `'use cache'` directive caches async function/component output; arguments and captured values form the cache key. Pair with `cacheLife` + `cacheTag`.
- `cacheLife` profiles: `default` 5m stale/15m revalidate/never expire · `minutes` 5m/1m/1h · `hours` 5m/1h/1d · `max` 5m/30d/1y. Short-lived caches (revalidate 0 or expire <5m) are excluded from prerenders.
- Invalidation:
  - `revalidateTag(tag, 'max')` — stale-while-revalidate; for Server Actions **and** Route Handlers. Recommended for catalog/CMS content.
  - `updateTag(tag)` — immediate, read-your-own-writes; Server Actions only.
  - `revalidatePath(path)` — coarser; prefer tags.
  - `refresh()` — re-renders the client router without revalidating tagged data.
- **Cache constraints:** cached scopes cannot read `cookies()`/`headers()`/`searchParams` (enforced through the call stack; can pass `next build` and fail at runtime under `next start`). Extract values outside and pass as arguments.
- **Serialization:** arguments use RSC serialization (primitives, plain objects, arrays, Date/Map/Set, React elements pass-through only). Return values additionally allow JSX. No class instances/functions/symbols.
- **Errors crossing cache boundaries lose custom classes** (`instanceof` fails, custom props lost; production replaces name/message with a generic error + digest). For expected failures return `{ ok: false, code: "NOT_FOUND" }` instead of throwing.
- Runtime storage: in-memory per-instance (ephemeral on serverless); `'use cache: remote'` for durable shared storage; `'use cache: private'` keeps results in the browser only (reads cookies/headers directly — use for session reads).
- **Cache keys and tags are plain text.** Never put PII/secrets in arguments or tag strings; key/tag on stable ids.
- Draft Mode re-executes all cached functions every request (CMS preview works without special casing).
- Self-hosted runtime cache persists across requests (`cacheMaxMemorySize` config); serverless generally does not.

## Auth patterns (Supabase fits here)

- Session reads happen at request time → behind `<Suspense>`. `use cache: private` gives session reads a lifetime cached in the browser only.
- Session-derived data: resolve user outside the cached scope, pass `userId` into a plain `use cache` function, tag it (`notes:<userId>`), invalidate with `updateTag`.
- **Pitfalls:** `cookies()` inside plain `use cache` throws; `redirect()` inside cached scope isn't cached (throws to interrupt); don't trust the client — re-verify session in every Server Function and Route Handler.
- Routes that depend on `params`/`searchParams` + session need `<Link prefetch={true}>` for instant prefetching.
- Keep the Data Access Layer pattern: one `getCurrentUser()` returning a narrow object; `server-only` package guards; taint sensitive values.

## Server Functions (Server Actions)

- Server Functions run on the server and are reachable via direct POST — **authorize inside every one**.
- Client Components import them from `'use server'` files; forms use `action=`; pending state via `useActionState`.
- Mutations follow the pattern: authorize → validate (Zod) → mutate in transaction → `updateTag`/`revalidateTag` → `refresh()`/`redirect()`.
- Cookies set/deleted inside an action re-render the current tree server-side.

## Route Handlers

- Web `Request`/`Response`; methods GET..OPTIONS; no `route.ts` alongside `page.tsx` in the same segment.
- `RouteContext<'/api/users/[id]'>` global type helper (types generated by `next dev`/`next build`/`next typegen`).
- POST/DELETE/etc. are never cached — fine for webhooks. GET handlers under Cache Components follow the prerender model (see above).

## Background jobs

- `after()` — best-effort post-response work (logging, analytics events). Lost on failure/crash.
- **Workflow SDK** — durable jobs: `'use workflow'` coordinator + `'use step'` units; retries failed steps; resumes across crashes/deploys; `sleep('3d')` pauses without compute; hooks/webhooks for external triggers; `start()` from a Route Handler or Server Function. Runs recorded and inspectable.
  - Self-hosted: **Postgres World** + worker started from `instrumentation.ts`; secure the workflow route at ingress.
  - Vercel: Vercel Workflow, no config.
  - Steps must be idempotent (they can re-run); arguments/results must be serializable.
- **Rule of thumb:** losing the work would be a bug → Workflow SDK; else `after()`.

## Routing & misc

- `proxy.ts` replaces the deprecated `middleware` convention (rename + export `proxy`).
- `typedRoutes: true` is stable; `LayoutProps`, `PageProps`, `RouteContext`, `Route` types are generated during dev/build.
- `next/font/google` self-hosts fonts (no runtime Google request) — Vazirmatn stays on `next/font/google` with `subsets: ["arabic"]`.
- `sitemap.ts` under Cache Components: use `'use cache'` + `cacheLife('max')` to prerender; verify the `○` static marker in the build route table.
- Node ≥ 20.9, TypeScript ≥ 5.1, browsers Chrome/Edge/Firefox 111+, Safari 16.4+.

## Instantiation checklist for Phase 1+ (copy into task specs)

1. Catalog reads → `'use cache'` + `cacheLife('hours')` + `cacheTag('catalog:product:<id>')` etc.
2. Cart/orders/user data → no `use cache`; `<Suspense>` boundaries with skeleton fallbacks.
3. Admin mutations → Server Functions: authz → validate → tx → `revalidateTag(..., 'max')` (+ `updateTag` for read-your-own-writes).
4. Webhooks → Route Handlers (POST), never cached.
5. Sitemap/robots → `use cache` + `cacheLife('max')`, tag `seo:sitemap`.
6. Jobs → Workflow SDK (`workflows/` folder), start from actions/handlers.
