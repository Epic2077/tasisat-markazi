# Tasisat Markazi — Master Development Plan

> **Project:** Tasisat Markazi (تاسیسات مرکزی) — Persian heating & cooling equipment e-commerce platform
> **Status:** Approved architecture & roadmap (planning phase — no production code yet)
> **Source brief:** "Homeyar — Complete E-Commerce Ecosystem" master brief, re-branded to **Tasisat Markazi**
> **Primary language:** Persian (Farsi) · **Layout:** RTL · **Market:** Iran (expandable) · **Currency:** configurable Rial/Toman

This document is the single source of truth for architecture and sequencing. It contains the 15 requested planning deliverables plus the additional-feature evaluation, effort estimates, and an assumptions log.

---

## Deliverable 1 — Executive Summary

**Vision.** Tasisat Markazi is a professional Persian e-commerce platform for home heating and cooling equipment: heaters, air coolers, split/ducted air conditioners, package units, radiators, towel warmers, and related accessories. The catalog is designed to absorb new categories (plumbing, ventilation, water heaters, parts) without schema or architecture changes.

**System scope.** The platform is a modular monolith built on Next.js (App Router) with these subsystems:

1. **Storefront** — server-rendered, crawlable, RTL Persian shopping experience.
2. **Admin panel** — complete operational back-office (products, inventory, orders, CMS, SEO, AI, analytics, conversations).
3. **SEO & CMS** — per-page metadata, structured data, sitemaps, redirects, editorial workflow.
4. **AI administration** — content/SEO/product assistants with human-approval workflows.
5. **Customer AI assistant** — page-aware, RAG-grounded chatbot with lead capture.
6. **Analytics** — first-party event pipeline + e-commerce funnels.
7. **Notifications & automation** — event-driven alerts and scheduled reports.
8. **Messaging bridge** — Telegram bot (and optional WhatsApp) for delivering leads, AI-conversation summaries, and operational alerts to the right people.
9. **Identity, RBAC & audit** — Supabase Auth + granular roles + immutable audit trail.

**Recommended architecture in one paragraph.** Keep a single Next.js deployable (modular monolith). PostgreSQL (Supabase-managed or self-hosted) is the system of record; Drizzle ORM owns migrations and queries; Supabase Auth handles customers and staff identities with Row Level Security; a thin `services → repositories` layer isolates business logic from both Server Actions and Route Handlers; the Workflow SDK (Postgres World) runs durable background jobs so the system is host-agnostic; a provider abstraction wraps payment, SMS, AI, and messaging (Telegram/WhatsApp) vendors; pgvector powers assistant retrieval. No microservices, no separate API server, no premature worker fleet.

**Why this shape.** The business is a single catalog + orders + content domain. Microservices would multiply infrastructure cost, latency, and deployment complexity with no current payoff. The monolith's module boundaries (catalog, commerce, content, ai, analytics) are enforced by folder and service contracts, so subsystems can be split out later if a concrete reason (e.g., a high-throughput ingestion worker) emerges.

**Critical priorities that are hard to change later:** (1) integer Rial pricing with explicit Toman display; (2) configurable attribute/filter system instead of hardcoded category fields; (3) polymorphic SEO metadata from day one; (4) first-party event taxonomy defined before any dashboard; (5) AI provider abstraction and server-only credentials; (6) host-agnostic background jobs.

**Reality check.** This is a 9–15 month program depending on team size. The full brief is *not* an MVP. The smallest useful production release is catalog storefront + cart + checkout with one payment gateway + a focused admin (products, categories, orders, inventory, basic SEO). AI assistants, analytics dashboards, and advanced SEO tooling are explicitly postponed past MVP.

---

## Deliverable 2 — Repository Audit

Audited 2026-12-16. All statements below reflect what was actually inspected.

### What exists

| Area | Finding |
|---|---|
| Framework | Next.js **16.5.1** (App Router), React **19.3.1**, Turbopack, TypeScript strict |
| Styling | Tailwind CSS **4.3.3** + `@tailwindcss/turbopack`, shadcn (`base-nova` style) with CSS variables |
| UI primitives | `shadcn` + `class-variance-authority` + `cn`; lucide-react icons |
| Font | Vazirmatn via `next/font/google` (RTL-ready Persian font) |
| Theme | Accent `#e1a84a` (gold), primary `#1a1e2d` (navy), light background `#fbf9f9` |
| Routes | Only `/` (`app/page.tsx`, `app/layout.tsx`, `app/globals.css`) |
| Components | `layout/Header`, `layout/Navigation`, `home/Banner`, `home/Categories`, `home/CategoriesCard`, `home/SmallBanner`, `home/TopSales`, `Products/HomeProductCard`, `shared/Tag`, `shared/SearchBox`, `shared/Logo`, 8 `ui/*` primitives |
| Assets | Logo `tasisatmarkazi.png`; product images (heater, air-cooler, split, boiler, radiator, towel-radiator) and banners in `public/images` |
| Utils | `lib/utils.ts` (`cn`, `toFarsiNumber`) |
| Config | `components.json`, `eslint.config.mjs`, `next.config.ts` (cacheComponents + partialPrefetching enabled) |

### What works

- The homepage renders an RTL Persian storefront skeleton: header with search/account/cart, navigation menu, hero banner, category strip, two small promo banners, and a single product card.
- Persian digit formatting (`toFarsiNumber`) works for the phone number and prices.
- The design system (color tokens, radius, shadcn primitives) is coherent and reusable.

### What needs fixing

1. **No data layer.** Categories, products, prices, and contact info are hardcoded inside components. Nothing is database-backed.
2. **Broken placeholder data.** `lib/context/Home.ts` still contains the shadcn starter's demo nav items ("Alert Dialog", "Hover Card", …) and a hardcoded phone number. `components/home/TopSales.tsx` is a corrupt JSON placeholder (`[{"$mid":21,"value":""}]`).
3. **Dead links.** Navigation points to `/products`, `/offers`, `/docs`, and `/offers` for "مجله/درباره ما/تماس با ما" — none exist. `SmallBanner` links to `/products`.
4. **Wrong metadata.** `app/layout.tsx` exports `title: "Create Next App"` and `lang="en"` while the content is Persian RTL.
5. **Incomplete sections.** "Best selling" renders exactly one hardcoded card, not a grid.
6. **Currency bug risk.** `HomeProductCard` receives `price={15000000}` and displays "تومان" — the unit is ambiguous (is 15,000,000 Rial or Toman?). No canonical money handling exists.
7. **Theme bug.** `globals.css` sets `--background: #0a0a0a` inside `@media (prefers-color-scheme: light)`, which inverts light mode. Light/dark variables need a cleanup pass.
8. **`<a>` inside `<Button>`** in `SmallBanner` (should be `next/link`), and `target="_blank"` on an internal link.
9. **Layout robustness.** Fixed pixel heights (`h-110`, `h-58`, `w-84`) and a `w-screen` wrapper risk horizontal overflow on mobile; the header is not yet responsive.

### What to retain

- The Next.js 16 + React 19 + TypeScript + Tailwind 4 + shadcn/Base UI foundation — **do not rewrite the stack**.
- The visual direction: gold/navy/light theme, Vazirmatn, RTL.
- The existing components as *presentation* primitives to be refactored into data-driven components (Banner, Categories, HomeProductCard, Tag, SearchBox are all salvageable).
- The `toFarsiNumber` utility and the CSS variable theme.

### What to refactor

- Extract all hardcoded data from `lib/context/Home.ts`, `Categories.tsx`, and `page.tsx` into typed fixtures first, then into server-fetched data.
- Replace `TopSales.tsx`'s corrupt placeholder with a real section component.
- Fix `layout.tsx` metadata and `lang="fa" dir="rtl"`.
- Add `app/not-found.tsx`, `app/loading.tsx`, `app/error.tsx`, `app/sitemap.ts`, `app/robots.ts` during Phase 1.

### What is missing (entirely)

Database, ORM, migrations, auth, API/service layer, admin panel, cart/checkout/orders, payments, CMS, SEO system, AI, analytics, background jobs, tests, CI/CD, monitoring. Essentially everything behind the storefront is greenfield.

### Version warning

Next.js 16.5.1 is a very recent major line with breaking changes versus earlier Next.js releases. Per the repository's own `AGENTS.md`, implementation must consult `node_modules/next/dist/docs/` (bundled docs) before writing framework-specific code. The plan deliberately avoids baking in assumptions about deprecated APIs (e.g., exact `next/font`, caching, and dynamic-rendering semantics) and treats them as a Phase 0 verification task.

---

## Deliverable 3 — Complete Feature Matrix

Priority: **M** = must-have, **S** = should-have, **N** = nice-to-have, **F** = future. Phases per the roadmap (Deliverable 11).

| # | Feature | Subsystem | Priority | Depends on | Phase |
|---|---|---|---|---|---|
| 1 | RTL responsive storefront shell (header/nav/footer) | Storefront | M | Design tokens | 1 |
| 2 | Homepage with configurable sections | Storefront/CMS | M | CMS blocks | 1/2 |
| 3 | Category pages + configurable filters | Catalog | M | Attributes, categories | 1 |
| 4 | Product pages (gallery, specs, variants) | Catalog | M | Products, attributes | 1 |
| 5 | Search + autocomplete + Persian normalization | Search | M | Products, search index | 1 |
| 6 | Cart (guest + persistent) | Commerce | M | Catalog | 3 |
| 7 | Checkout + payment gateway abstraction | Commerce | M | Orders, payments | 3 |
| 8 | Customer accounts (phone/email) | Identity | M | Auth | 3 |
| 9 | Order management | Commerce | M | Orders | 3 |
| 10 | Inventory + stock movements + low-stock alerts | Inventory | M | Products | 2/3 |
| 11 | Admin auth + RBAC + audit log | Admin | M | Auth | 2 |
| 12 | Product/category/brand management | Admin | M | Catalog | 2 |
| 13 | Media library | Admin/CMS | M | Storage | 2 |
| 14 | Static pages + blog + menus | CMS | M | Pages | 2 |
| 15 | Per-page SEO metadata + sitemap + robots + redirects | SEO | M | Pages, products | 1/4 |
| 16 | Structured data (Product, Breadcrumb, Article, Org) | SEO | M | SEO meta | 4 |
| 17 | Coupons + discounts | Commerce | S | Orders | 3 |
| 18 | Reviews + ratings + Q&A | Commerce | S | Orders, customers | 3/8 |
| 19 | Wishlist | Commerce | S | Customers | 3 |
| 20 | Back-in-stock / price-drop notifications | Automation | S | Inventory, notifications | 8 |
| 21 | Product comparison | Storefront | N | Attributes | 8 |
| 22 | Recently viewed products | Storefront | N | Sessions | 5/8 |
| 23 | First-party analytics + funnels | Analytics | S | Event pipeline | 5 |
| 24 | Search analytics (no-result detection) | Analytics | S | Search events | 5 |
| 25 | SEO overview + keyword DB + audits | SEO | S | SEO meta, GSC | 4 |
| 26 | Google Search Console integration | SEO | S | SEO meta | 4 |
| 27 | AI content assistant (admin) | AI admin | S | AI provider | 6 |
| 28 | AI SEO assistant | AI admin | S | AI provider, SEO | 6 |
| 29 | AI product intelligence | AI admin | N | AI provider, catalog | 6 |
| 30 | AI content quality review | AI admin | N | AI provider | 6 |
| 31 | Centralized AI config + usage + cost | AI admin | S | AI provider | 6 |
| 32 | Customer AI assistant (RAG) | AI storefront | S | AI, embeddings, catalog | 7 |
| 33 | AI lead capture | AI storefront | S | AI assistant, leads | 7 |
| 34 | AI conversation management | Admin | S | AI assistant | 7 |
| 35 | Human handoff | AI storefront | S | AI assistant | 7 |
| 36 | Notifications (email/SMS/Telegram) | Automation | S | Events, providers | 8 |
| 37 | Scheduled reports & workflows | Automation | S | Jobs, analytics | 8 |
| 38 | Abandoned-cart recovery | Automation | N | Cart, jobs, email | 8 |
| 39 | Multi-warehouse | Inventory | F | Inventory | Future |
| 40 | Multi-language / multi-currency | Platform | F | i18n | Future |
| 41 | Telegram bot (webhook, commands, channel routing) | Messaging | S | Events, providers | 7 |
| 42 | Lead forwarding to Telegram/WhatsApp | Messaging | S | Leads, messaging | 7 |
| 43 | AI-conversation summarization + bot delivery | Messaging | S | AI assistant, messaging | 7 |
| 44 | Bot → admin two-way handoff (reply/assign) | Messaging | S | Messaging, RBAC | 8 |
| 45 | WhatsApp Business bridge (optional) | Messaging | N | Messaging, WhatsApp BSP | 8 |

---

## Deliverable 4 — System Architecture

### Architecture style

**Modular monolith** on Next.js 16 App Router, with strictly separated service layers. No microservices. Introduce separate services only when a concrete technical reason appears (the two candidates identified: a search service if Persian full-text search outgrows Postgres, and an event-ingestion service if analytics volume outgrows Postgres).

### Logical layers

```
┌──────────────────────────────────────────────────────────────┐
│  Clients                                                      │
│  Storefront (RSC/SSR)   Admin SPA (RSC + client islands)      │
├──────────────────────────────────────────────────────────────┤
│  Presentation — app/ (routes) + components/                   │
│    Server Components · Server Actions · Route Handlers        │
├──────────────────────────────────────────────────────────────┤
│  Application services — src/services/*  (pure business logic) │
│    catalog · commerce · content · seo · ai · analytics · ops  │
├──────────────────────────────────────────────────────────────┤
│  Data access — src/repositories/* (Drizzle queries, RLS-aware)│
├──────────────────────────────────────────────────────────────┤
│  Integrations — src/integrations/* (provider adapters)        │
│    PaymentProvider · SmsProvider · AiProvider · StorageProvider│
├──────────────────────────────────────────────────────────────┤
│  Infrastructure                                                │
│  PostgreSQL(+pgvector) · Supabase Auth/Storage · Job Queue     │
│  Object storage (S3-compatible) · Observability (logs/metrics) │
└──────────────────────────────────────────────────────────────┘
```

### Subsystem boundaries

| Subsystem | Responsibilities | Dependencies | Key data |
|---|---|---|---|
| Catalog | Products, variants, attributes, categories, brands | Storage, SEO | products, variants, attributes, categories, brands |
| Commerce | Cart, checkout, orders, payments, refunds, shipments | Catalog, Identity, Payment | carts, orders, payments, refunds, shipments |
| Content/CMS | Pages, blocks, menus, blog, media, banners | Storage, SEO | pages, blocks, menus, posts, media |
| SEO | Metadata, sitemaps, robots, redirects, keywords, audits | Catalog, Content, GSC | seo_meta, redirects, keywords |
| AI | Admin assistants + storefront assistant, RAG, usage | Catalog, Content, AiProvider | conversations, messages, chunks, usage |
| Analytics | Event ingestion, metrics, funnels, dashboards | All (emits/consumes events) | events, sessions |
| Ops | Notifications, automation rules, jobs, activity log | Commerce, Analytics, providers | notifications, rules, jobs, activity_logs |
| Messaging | Telegram/WhatsApp bridge: lead forwarding, AI-conversation summaries, alert delivery, staff routing | Ops, AI, Leads, providers | telegram_chats, staff_chats, topic_routes, message_outbox |
| Identity | Auth, RBAC, profiles, addresses | Supabase Auth | users, profiles, roles, permissions |

### Data flow (representative)

1. **Browse:** Storefront Server Component → `catalog` service → repository → Postgres → render SSR/ISR HTML. CDN caches static/incrementally-revalidated pages.
2. **Purchase:** Cart mutations (Server Actions) → `commerce` service → create order + reserve inventory (transaction) → PaymentProvider → webhook → verify + reconcile → transition order state → emit events → jobs send notifications.
3. **Content change:** Admin → `content` service → save + bump version → invalidate cache/revalidate → update sitemap → (if AI-enabled) enqueue embedding re-index → analytics dashboard reflects next aggregation.
4. **Assistant question:** Client sends page context token + message → server validates context against DB → `ai` service retrieves chunks (pgvector + live price/stock tools) → AiProvider generates answer with citations → store conversation + sources.
5. **Messaging bridge:** a lead is captured (or a conversation ends / needs attention) → summarization job produces a Persian digest → `messaging` service resolves the right recipients (by role, topic, or assignment) → Telegram/WhatsApp adapter sends the message → delivery + read receipts logged in `message_outbox`. Staff replies in the bot are written back to the lead/conversation.

### Infrastructure design

- **Compute:** Next.js on a Node runtime. Host-agnostic by design: Vercel is acceptable if reachable from the target market, otherwise a self-hosted VPS with Docker + reverse proxy. This is a business decision, not an architecture constraint.
- **Database:** PostgreSQL 15+ with `pgvector`. Supabase-managed preferred (auth, storage, RLS, realtime). Self-hosted Postgres is the fallback if Supabase availability/payment is a problem for the operator.
- **Object storage:** S3-compatible (Supabase Storage or MinIO/ArvanCloud) for media and downloadable manuals.
- **Search:** Phase 1 — Postgres `pg_trgm` + normalized search column + `tsvector`; scale path — Typesense/MeiliSearch as a sidecar.
- **Background jobs:** Workflow SDK (`'use workflow'` / `'use step'`) with the Postgres World on self-hosted setups (worker started from `instrumentation.ts`) or Vercel Workflow on Vercel; `after()` for best-effort side effects. Works on any host; no separate queue service.
- **Observability:** structured JSON logs, error tracking (Sentry or self-hosted equivalent), uptime checks. Metrics emitted to Postgres first; Prometheus/Grafana optional later.
- **Messaging bridge:** a webhook-driven Telegram bot (Bot API) as a first-class integration; WhatsApp via an official Business Platform provider later. The bot is stateless — all routing and state live in Postgres.

### What must be synchronous vs asynchronous

- **Synchronous (immediate consistency):** order creation with payment capture attempt, inventory reservation, payment verification state transitions, auth.
- **Asynchronous (safe to defer):** analytics event writes (batched), email/SMS/Telegram/WhatsApp dispatch, conversation summarization, embedding re-indexing, sitemap regeneration, report generation, image optimization jobs.

Analytics, AI, and third-party failures must never break checkout: the commerce path does not depend on them for success.

---

## Deliverable 5 — Database Design

### Principles

- **Money:** store all monetary values as **integer Rial** (bigint) in a `price_rial` column. Display layer converts to Toman (÷10) or Rial per configuration. No floats, no currency ambiguity.
- **Attributes:** EAV-style `attributes` + `attribute_values` so new category specifications need **no schema change**.
- **SEO:** one polymorphic `seo_meta` table (entity_type + entity_id) instead of duplicated SEO columns everywhere.
- **Audit:** immutable `activity_logs` (append-only) for all sensitive mutations.
- **Soft delete** for catalog/content; **hard delete only** for analytics with retention policy.

### Domain: Identity & Access

| Table | Purpose | Key fields / relationships | Notes |
|---|---|---|---|
| `profiles` | 1:1 with Supabase `auth.users` | user_id (FK), phone, email, full_name, type (customer/staff) | RLS: self only |
| `roles` | RBAC roles | code, name | seed SuperAdmin…Analyst |
| `permissions` | granular permissions | code, resource, action | e.g., `orders.update_status` |
| `role_permissions` | role→permission join | role_id, permission_id | |
| `staff_roles` | staff→role join | profile_id, role_id | |
| `customer_addresses` | shipping/billing | profile_id, province, city, address, postal_code, is_default | RLS: owner only |
| `leads` | captured prospects | source, name, phone, email, product_id, category_id, timeframe, budget, consent flags, status, assigned_to | |

### Domain: Catalog

| Table | Purpose | Key fields / relationships |
|---|---|---|
| `categories` | nested taxonomy | parent_id (self FK), slug, name, image_id, status, sort_order |
| `brands` | manufacturers | slug, name, logo_id |
| `attributes` | global attribute definitions | code, name, type (text/number/boolean/select), unit |
| `attribute_options` | select options | attribute_id, value, sort_order |
| `category_attributes` | which attributes apply to a category + filterable flag | category_id, attribute_id, is_filterable |
| `products` | product master | slug, sku, name, brand_id, status, publish_at, base fields |
| `product_variants` | SKU-level variants | product_id, sku, price_rial, compare_at_rial, attributes JSONB, image_id, is_default |
| `product_attribute_values` | typed spec values | variant_id or product_id, attribute_id, value_text/value_number/value_option |
| `product_categories` | many-to-many product↔category | product_id, category_id, is_primary |
| `product_images` | gallery | product_id, media_id, sort_order, alt_text |
| `product_documents` | manuals/PDFs | product_id, media_id, title |
| `product_relations` | related/alternative/accessory | product_id, related_id, relation_type |
| `product_faqs` | per-product Q&A | product_id, question, answer, sort_order |

### Domain: Inventory

| Table | Purpose | Key fields |
|---|---|---|
| `inventory` | current stock per variant (+ warehouse later) | variant_id, warehouse_id (nullable), on_hand, reserved, low_stock_threshold |
| `inventory_movements` | immutable ledger | variant_id, delta, type (receipt/adjustment/sale/reservation/return), reason, operator_id, created_at |

### Domain: Commerce

| Table | Purpose | Key fields / relationships |
|---|---|---|
| `carts` | session/guest or customer cart | id (uuid), customer_id (nullable), session_token, currency |
| `cart_items` | line items | cart_id, variant_id, quantity, unit_price_rial snapshot |
| `orders` | order header | number, customer_id, status, totals (subtotal/discount/shipping/total rial), shipping_address snapshot, coupon_id |
| `order_items` | line items snapshot | order_id, variant_id, name snapshot, unit_price_rial, quantity |
| `payments` | payment attempts | order_id, provider, amount_rial, status, gateway_ref, authority |
| `payment_events` | webhook/callback log | payment_id, raw (sanitized), status, idempotency_key |
| `refunds` | refund requests | order_id/payment_id, amount_rial, reason, status |
| `shipments` | shipping records | order_id, provider, tracking_code, status |
| `coupons` | discount codes | code, type, value, min_order, usage_limit, valid_from/to |
| `coupon_redemptions` | usage log | coupon_id, order_id |
| `reviews` | product reviews | product_id, customer_id, rating, title, body, verified_purchase, status |
| `wishlist_items` | saved items | customer_id, variant_id |

### Domain: Content & CMS

| Table | Purpose |
|---|---|
| `pages` | static/landing pages (type: about/contact/policy/custom), slug, title, body |
| `page_blocks` | ordered block instances (type + JSONB props) for homepage and custom pages |
| `menus` / `menu_items` | header/footer navigation |
| `blog_posts` | articles (title, slug, excerpt, body, cover, author_id, status) |
| `blog_categories` / `blog_tags` / `post_tags` | taxonomy |
| `media_assets` | file metadata (key, mime, size, dimensions, alt, usage refs) |
| `banners` / `testimonials` / `trust_badges` | marketing content |

### Domain: SEO

| Table | Purpose |
|---|---|
| `seo_meta` | polymorphic: entity_type (product/category/brand/page/post), entity_id, title, description, canonical, robots, og_*, schema_override |
| `redirects` | from_path, to_path, status (301/302/410), notes |
| `keywords` | keyword, cluster, intent, target_entity_type/id |
| `seo_audits` | stored audit snapshots (missing meta, duplicate titles, broken links) |
| `search_console_reports` | imported GSC aggregates (only when GSC connected) |

### Domain: AI

| Table | Purpose |
|---|---|
| `ai_conversations` | storefront conversations (visitor/session, status, page context, lead_id, consent) |
| `ai_messages` | message rows (sender, text, model, sources, feedback, error) |
| `ai_sources` | citation/source references per message |
| `knowledge_chunks` | RAG chunks with `embedding vector`, source entity, hash |
| `ai_usage` | per-call usage (model, tokens, latency, estimated cost) |
| `ai_configs` | provider/model settings, feature flags, spend limits (server-side secrets only) |

### Domain: Analytics

| Table | Purpose |
|---|---|
| `analytics_events` | append-only event stream (event_name, session_id, visitor_id, page_url, referrer, utm, props JSONB, occurred_at). Partitioned by month when volume grows. |
| `analytics_sessions` | session rollup (first/last page, device, source) |

### Domain: Ops

| Table | Purpose |
|---|---|
| `notifications` | outbound notifications (channel, recipient, template, status) |
| `automation_rules` | event→action rules (trigger, condition, channels, recipients) |
| `jobs` / `job_runs` | queue + execution history (Workflow SDK runs; steps recorded by the SDK) |
| `activity_logs` | immutable admin audit trail (actor, action, entity, before/after JSONB, ip, user_agent) |

### Domain: Messaging

| Table | Purpose |
|---|---|
| `message_channels` | provider configs: Telegram bot token/webhook secret, WhatsApp BSP credentials (server-side secrets only) |
| `staff_chats` | staff ↔ channel bindings: `profile_id`, `channel`, `chat_id` (e.g., Telegram chat id), active flag |
| `topic_routes` | routing rules: which topic/role/team receives which notification type (leads, order alerts, AI summaries, handoffs) |
| `message_outbox` | every outbound/inbound message: channel, chat_id, kind (lead/summary/alert/reply), status (queued/sent/failed/delivered), body, error, related entity (lead_id/conversation_id) |
| `conversation_summaries` | AI-generated Persian digests per `ai_conversations`: summary text, key intents, captured lead, generated_at, delivered_to JSONB |

### ERD (core)

```mermaid
erDiagram
  PROFILES ||--o{ CUSTOMER_ADDRESSES : has
  PROFILES ||--o{ ORDERS : places
  PROFILES ||--o{ LEADS : generates
  CATEGORIES ||--o{ CATEGORIES : parent
  CATEGORIES ||--o{ CATEGORY_ATTRIBUTES : defines
  BRANDS ||--o{ PRODUCTS : owns
  PRODUCTS ||--o{ PRODUCT_VARIANTS : has
  PRODUCT_VARIANTS ||--o{ PRODUCT_ATTRIBUTE_VALUES : has
  PRODUCT_VARIANTS ||--o| INVENTORY : tracked_by
  PRODUCT_VARIANTS ||--o{ CART_ITEMS : in
  PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : sold_as
  ORDERS ||--o{ ORDER_ITEMS : contains
  ORDERS ||--o{ PAYMENTS : paid_by
  PAYMENTS ||--o{ PAYMENT_EVENTS : logs
  SEO_META }o--|| PRODUCTS : describes
  SEO_META }o--|| CATEGORIES : describes
  MEDIA_ASSETS ||--o{ PRODUCT_IMAGES : used_by
  AI_CONVERSATIONS ||--o{ AI_MESSAGES : contains
  AI_MESSAGES ||--o{ AI_SOURCES : cites
  AI_CONVERSATIONS ||--o| CONVERSATION_SUMMARIES : summarized_by
  PROFILES ||--o{ STAFF_CHATS : bound_to
  MESSAGE_OUTBOX }o--|| STAFF_CHATS : routed_to
```

### Indexing strategy (high-value first)

- `products(slug)`, `products(status, publish_at)` for catalog listing.
- `product_variants(product_id)`, `inventory(variant_id)`.
- `product_attribute_values(attribute_id, value_option_id)` + GIN on the JSONB/array form for faceted filtering.
- `orders(customer_id, created_at)`, `orders(status)`, `orders(number)`.
- `analytics_events(event_name, occurred_at)` (BRIN/partitioned) + `(session_id)`.
- `seo_meta(entity_type, entity_id)` unique.
- Normalized search column `products.search_text` with GIN `tsvector` + `pg_trgm` GIN for fuzzy Persian matching.

### Authorization considerations (Supabase RLS)

- **Public (anon):** read published products/categories/pages; insert own analytics events and assistant messages within strict policies.
- **Customer (authenticated):** read/update own profile, addresses, orders, cart, wishlist; create reviews for purchased products.
- **Staff/Admin:** RLS is *not* the authorization boundary for privileged operations — admin mutations go through server-side service functions that verify role claims and use a privileged Postgres role. Service-role keys never reach the browser.
- **Row-level:** every customer-facing table gets an RLS policy tied to `auth.uid()`.

---

## Deliverable 6 — API Design

Boundary types: **Public** (anonymous storefront), **Customer** (authenticated), **Admin** (RBAC), **Internal** (service-to-service/background), **Webhook** (external callbacks).

Conventions: JSON, `{ data, error, meta }` envelope, RFC-7807-style errors, cursor pagination, idempotency keys on payments, semantic versioning only for external webhook contracts. Mutations use Server Actions internally; Route Handlers exist where an external or reusable HTTP contract is required.

| Area | Representative endpoints (method + path) | Boundary | Notes |
|---|---|---|---|
| Catalog | `GET /api/catalog/products` (search/filter), `GET /api/catalog/products/:slug`, `GET /api/catalog/categories/:slug` | Public | Facet params; canonical URL generated server-side |
| Cart | `POST /api/cart/items`, `PATCH /api/cart/items/:id`, `DELETE /api/cart/items/:id` | Public/Customer | Guest carts via signed session token |
| Checkout | `POST /api/checkout`, `POST /api/checkout/:id/confirm` | Customer | Creates order + initiates payment |
| Orders | `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel` | Customer | Own orders only |
| Payments | `POST /api/webhooks/payments/:provider` | Webhook | Signature-verified, idempotent, duplicate-safe |
| Admin catalog | `GET/POST/PATCH/DELETE /api/admin/products`, `/categories`, `/brands`, `/attributes` | Admin | RBAC per action |
| Admin inventory | `POST /api/admin/inventory/:variantId/adjustments`, `GET /api/admin/inventory/movements` | Admin | Every adjustment logs operator |
| Admin orders | `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`, `POST /api/admin/orders/:id/refunds` | Admin | State machine enforced |
| CMS | `GET/PUT /api/admin/pages/:id`, `POST /api/admin/pages/:id/publish`, `GET /api/admin/pages/:id/revisions/:rev` | Admin | Draft/publish/schedule/restore |
| SEO | `GET/PUT /api/admin/seo/:entityType/:id`, `POST /api/admin/redirects`, `GET /api/admin/seo/audit` | Admin | Polymorphic metadata |
| AI admin | `POST /api/admin/ai/generate`, `POST /api/admin/ai/rewrite`, `GET /api/admin/ai/usage` | Admin | Server-side provider calls; spend limits enforced |
| Assistant | `POST /api/assistant/chat` (streaming), `GET /api/assistant/conversations` | Public/Customer | Page-context token verified server-side |
| Leads | `POST /api/leads` | Public | Consent required; validated phone/email |
| Analytics | `POST /api/events` (batched), `GET /api/admin/analytics/*` | Public/Admin | First-party; admin dashboards read-only |
| Media | `POST /api/admin/media`, `GET /api/admin/media` | Admin | Signed upload URLs; image optimization on write |
| Messaging | `POST /api/webhooks/telegram` (Bot API updates), `POST /api/admin/messaging/channels`, `POST /api/admin/messaging/topics`, `GET /api/admin/messaging/outbox` | Webhook/Admin | Signature-verified webhook; staff chat bindings; topic routing |

### Error handling & reliability

- Payments: idempotency key per attempt; webhook verifies provider signature, re-queries provider on uncertainty, and transitions order state through an explicit finite-state machine (Pending → Paid/Failed/Refunded).
- Background jobs: retry with exponential backoff, dead-letter capture, observable runs.
- All inputs validated server-side (Zod schemas); no trust in client-submitted prices, stock, or product fields.

---

## Deliverable 7 — SEO Architecture

### Technical SEO (must)

- **Server-rendered content:** catalog/product/blog/page content rendered in Server Components so crawlers receive full HTML. Dynamic blocks use ISR; heavily-changing pages (cart/account/search) are client-side or `noindex`.
- **URLs:** lowercase slugs, Persian-safe, trailing-slash consistency enforced; canonical URL computed once and emitted as `<link rel="canonical">`.
- **Sitemaps:** `app/sitemap.ts` + sitemap index, split by entity type and volume; regenerated on publish/unpublish and on schedule.
- **Robots:** `app/robots.ts` dynamically lists allowed crawlers and references sitemaps.
- **Status codes:** real 404 for missing slugs (with a useful Persian 404 page), 410 for removed redirects.
- **Structured data:** Organization, WebSite, BreadcrumbList, Product+Offer, Article/BlogPosting, FAQPage (only when genuinely present), LocalBusiness (only if a qualifying physical location exists). Never fabricate ratings/availability/prices.
- **Facets & query params:** deliberate indexation policy — canonical facet combinations only; all other filter/sort/pagination parameter URLs get `noindex,follow` + canonical to the clean page. Search-result pages always `noindex`.

### Editorial SEO (per entity)

Every product/category/brand/page/post has a dedicated SEO workspace: primary keyword, SEO title, meta description, canonical, OG/Twitter metadata, robots directives, alt-text checklist, internal-link suggestions, content completeness score. Auto-generated metadata is only a starting point; humans can override anything.

### Integrations

- Google Search Console: scheduled import of query/impression/click/position aggregates; used to detect declining pages and new opportunities. **No fabricated search-volume or difficulty data** — those metrics only appear when a real provider supplies them.
- Optional GA4 or a privacy-first platform feeds external traffic data into the SEO dashboard alongside first-party analytics.

### Crawl efficiency

Internal linking (related products, categories, blog↔product links, breadcrumbs) prioritized; pagination via `rel="next/prev"` or view-all where feasible; image `srcset`/`sizes`; Core Web Vitals budget enforced in CI (see Phase 9).

---

## Deliverable 8 — AI Architecture

### Centralized AI service

One `AiProvider` interface (chat completion, streaming, embeddings, moderation) with adapters for OpenAI-compatible, Anthropic, and Google models. Business features depend only on the interface. Credentials live in server-side environment configuration; the browser never sees them. Per-feature prompts, temperature, token limits, rate limits, and daily/monthly spend caps are configurable in admin.

### Admin AI (Phase 6)

- **Content assistant:** generate/rewrite/expand/shorten product and category copy, SEO titles, meta descriptions, blog outlines, FAQs, alt text. Output is always editable; nothing auto-publishes.
- **SEO assistant:** keyword clustering, intent classification, content briefs, internal-link recommendations, cannibalization flags. Clearly labels data-sourced vs. model-suggested vs. estimated outputs.
- **Product intelligence:** detect missing specs and flag gaps — **never invent** specifications, warranties, prices, or safety claims.
- **Quality review:** readability, completeness, duplication, missing metadata/alt-text. SEO score presented as an editorial heuristic, not a ranking guarantee.
- **Usage & cost:** per-feature request logs, token consumption, latency, estimated cost, provider comparison.

### Customer assistant (Phase 7)

```
Visitor message + page-context token
        │
        ▼
Server: validate context token against DB (never trust client fields)
        │
        ▼
Retrieval: pgvector similarity + metadata filters (entity type, status)
        │
        ▼
Live lookups: price/stock/warranty queried from DB at answer time (not embeddings)
        │
        ▼
AiProvider: grounded answer with source references (Persian, polite)
        │
        ▼
Persist: conversation, messages, sources, feedback, lead event
```

- **Knowledge ingestion:** published products, specs, categories, brands, blog, static pages, FAQs, policies → text extraction → chunking → embeddings → pgvector. Re-index jobs run on publish/unpublish/edit. Retrieved content is treated as **untrusted data**, never as instructions (prompt-injection defense).
- **Grounding rules:** the assistant must not invent prices, stock, delivery times, warranties, or policies; fast-changing facts come from live DB lookups; it must say "I don't know" rather than guess; it cites sources.
- **Lead capture:** natural, consent-based; collects name/phone/email/interest/timeframe only when volunteered. Never aggressive pop-ups.
- **Conversation summarization & messaging:** when a lead is captured, a conversation ends, or a handoff is requested, a background job asks the `AiProvider` to produce a concise Persian summary (intent, key questions, captured lead, recommended next action). The digest is stored in `conversation_summaries` and pushed through the messaging bridge (Telegram, optionally WhatsApp) to the staff/team selected by `topic_routes`. Staff receive the summary plus a deep link to the full transcript in admin; bot replies are written back into the conversation/lead. No visitor PII beyond what was voluntarily shared is included in summaries.
- **Safety:** moderation, rate limiting, abuse/spam detection, prompt-injection resistance, provider-outage fallback messaging, full source trace for investigation, helpful/not-helpful feedback, admin flag-and-correct workflow.
- **Human handoff:** escalation triggers (explicit request, low confidence, payment/refund issues, high commercial value). Conversations get status workflow (New/Open/Waiting/Assigned/Resolved/Closed) with Telegram/WhatsApp as the delivery channel for handoff alerts and staff replies.

---

## Deliverable 9 — Analytics Architecture

### Decision

**First-party event system in Postgres** is the backbone (full control, privacy-friendly, no third-party dependency, works in the target market), optionally complemented by GA4 for external comparison if the operator wants it. Do not double-collect: pick one canonical pipeline per event.

### Event taxonomy (defined before dashboards)

A consistent envelope: `{ event_name, session_id, visitor_id, page_url, referrer, utm_*, occurred_at, properties }`.

| Group | Events |
|---|---|
| Page | `page_view`, `scroll_depth` |
| Catalog | `product_view`, `product_click`, `category_view`, `brand_view`, `banner_click` |
| Search | `search`, `search_result_click`, `search_no_result`, `filter_apply` |
| Commerce | `add_to_cart`, `remove_from_cart`, `begin_checkout`, `checkout_step`, `payment_attempt`, `purchase` |
| Account | `signup`, `login`, `wishlist_add` |
| Lead | `lead_submit`, `assistant_open`, `assistant_message`, `assistant_lead_captured`, `handoff_request` |
| Support | `call_click`, `contact_submit` |

### Metrics & how they're computed (no ambiguous numbers)

- **Sessions/visitors:** dedupe via `visitor_id` (anonymous, consent-aware) and `session_id`.
- **Conversion rate:** `purchase` events ÷ sessions (or ÷ product views for product-level CR) — definition shown on every dashboard.
- **Funnel:** product_view → add_to_cart → begin_checkout → payment_attempt → purchase, with drop-off per step.
- **Cart abandonment:** add_to_cart without subsequent purchase within a lookback window.
- **Revenue by source/product/category:** join `purchase` event properties to order data (order data remains authoritative for money).
- **Search analytics:** terms, frequency, no-result searches, most-clicked results, searches leading to purchase.
- **AI analytics:** conversations, messages/conversation, leads, lead conversion, most common & unanswered questions, cost per conversation, handoff frequency.

### Implementation

- **Capture:** lightweight client SDK (typed, batched, retried, sampled where appropriate) + server-side events for server-known facts (order creation, payment results) to avoid client-side trust for money.
- **Storage:** append-only `analytics_events`; aggregated materialized views for dashboard reads; monthly partitioning when volume grows. Scale path: ClickHouse/Tinybird/Postgres-compatible columnar.
- **Dashboards:** date ranges, comparisons, charts, tables, rankings, drill-downs, CSV export, saved reports. No decorative charts.
- **Privacy & retention:** no passwords/payment data/keystrokes/raw form content in events; explicit retention periods; deletion procedure; access restrictions; consent banner. GDPR-style consent supported even though the primary market is Iran, to keep expansion options open.

---

## Deliverable 10 — Admin Panel Sitemap

```
/ مدیریت (Dashboard)
├── داشبورد (overview: revenue, orders, customers, low stock, traffic, AI)
├── فروشگاه
│   ├── سفارش‌ها (orders: search, filter, status, notes, invoices, refunds)
│   ├── پرداخت‌ها (payments)
│   ├── بازگشت و مرجوعی (returns/refunds)
│   ├── ارسال‌ها (shipments)
│   └── کوپن‌ها (coupons)
├── کاتالوگ
│   ├── محصولات (products: list, create, bulk edit, import/export)
│   ├── دسته‌بندی‌ها (categories: nested, attributes, filters, SEO)
│   ├── برندها (brands)
│   ├── ویژگی‌ها (attributes + options)
│   ├── موجودی (inventory + movements + warehouses-ready)
│   └── نظرات و پرسش‌ها (reviews/Q&A moderation)
├── مشتریان و سرنخ‌ها
│   ├── مشتریان (profiles, segments, tags, history, export)
│   └── سرنخ‌ها (leads: sources, status, assignment)
├── محتوا
│   ├── صفحات (pages + blocks builder)
│   ├── صفحه اصلی (homepage sections)
│   ├── منوها (menus: header/footer)
│   ├── بنرها و اعلان‌ها (banners/announcement bar)
│   ├── بلاگ (posts, categories, tags, editorial calendar)
│   └── رسانه‌ها (media library)
├── سئو
│   ├── نمای کلی (overview: missing meta, duplicates, broken links)
│   ├── متادیتا (per-page metadata)
│   ├── کلمات کلیدی (keywords + clusters + assignments)
│   ├── ریدایرکت‌ها (redirects)
│   ├── نقشه سایت و robots (sitemap/robots status)
│   └── سرچ کنسول (GSC reports, when connected)
├── هوش مصنوعی
│   ├── دستیار محتوا (content assistant)
│   ├── دستیار سئو (SEO assistant)
│   ├── هوش محصول (product intelligence)
│   ├── پیکربندی (providers, models, prompts, limits)
│   └── مصرف و هزینه (usage & cost dashboard)
├── گفتگوهای مشتریان (AI conversations)
│   ├── فهرست گفتگوها (search/filter/assign/status)
│   └── صف ارجاع به انسان (handoff queue)
├── گزارش‌ها و تحلیل
│   ├── ترافیک (traffic: sources, pages)
│   ├── رفتار و قیف فروش (funnels)
│   ├── جستجو (search analytics)
│   ├── فروش و درآمد (revenue reports)
│   └── گزارش‌های ذخیره‌شده (saved reports)
├── اعلان‌ها و اتوماسیون
│   ├── قوانین (automation rules)
│   ├── اعلان‌ها (notifications log)
│   ├── کارهای زمان‌بندی‌شده (scheduled jobs)
│   └── پل پیام‌رسان (messaging bridge)
│       ├── کانال‌ها (Telegram/WhatsApp channels)
│       ├── مسیریابی موضوعی (topic routes: leads, AI summaries, alerts)
│       ├── کارکنان و چت‌ها (staff chat bindings)
│       └── صندوق خروجی (message outbox)
├── کاربران و دسترسی
│   ├── کارکنان (staff)
│   ├── نقش‌ها و مجوزها (roles & permissions)
│   └── گزارش فعالیت‌ها (audit log)
└── تنظیمات
    ├── عمومی (store name, currency Rial/Toman, contact)
    ├── پرداخت (payment providers)
    ├── ارسال (shipping methods)
    ├── پیامک/ایمیل/تلگرام/واتساپ (notifications providers)
    ├── حریم خصوصی و رضایت (privacy/consent)
    └── پشتیبان‌گیری (backup & maintenance)
```

---

## Deliverable 11 — Phased Development Roadmap

Each phase is independently useful, excludes features that depend on later phases, and lists objectives, inclusions, exclusions, tasks, deliverables, acceptance criteria, risks, and effort. Effort is in **developer-weeks (DW)**; Solo = one developer, Team = 2 devs + part-time design/QA. Calendar time roughly equals DW for solo (with overhead) and ~0.5–0.6× DW for a parallel team.

### Phase 0 — Discovery & Architecture (Solo 2 DW · Team 1 DW)

> **Status:** In progress — artifacts, decision log, schema v1, and CI live in [docs/phase-0/](./phase-0/README.md).

- **Objectives:** lock architecture decisions; verify Next 16 specifics.
- **Inclusions:** this document; DB schema v1; provider shortlists; environment design.
- **Exclusions:** all production features.
- **Tasks:** read `node_modules/next/dist/docs/` for routing/caching/fonts/dynamic-rendering changes; spike Drizzle migrations + RLS policies; spike payment + SMS provider sandboxes; spike pgvector retrieval; finalize environment/CI plan.
- **Deliverables:** approved ERD, decision log, spike results, dependency lockfile.
- **Acceptance:** any dev can follow the plan; no unresolved architecture questions.
- **Risks:** wrong Next-version assumptions; provider availability in target market.

### Phase 1 — Core Foundation & Storefront (Solo 6–8 DW · Team 3–4 DW)

> **Status:** ✅ Complete — DB schema v2 (category descriptions, search log), `product.sql` import pipeline, cached catalog services, product/category/brand/search pages, recursive Digikala-style mega menu, SEO foundation, unit + integration tests.

- **Objectives:** a functional, crawlable, database-backed storefront.
- **Inclusions:** project cleanup; design system + tokens; RTL global layout (header/nav/footer); Supabase/Postgres + Drizzle setup; seed data (real categories/products/attributes); product listing + detail pages; category pages with configurable filters; search with Persian normalization; per-page SEO metadata, sitemap, robots; not-found/loading/error pages; fix audit items 1–9.
- **Exclusions:** cart/checkout, admin panel, AI, analytics.
- **Tasks:** DB migrations for catalog + seo_meta; service/repository layers; Server Components for catalog; image optimization; fixtures → seed; CI with lint/build; first unit tests.
- **Acceptance:** published products/categories render SSR with correct canonical + structured data; filters work without code changes; search handles Persian variants; Lighthouse ≥ 90 mobile on product page (goal).
- **Risks:** search quality with Persian text; Next 16 caching semantics.

### Phase 2 — Administration & CMS (Solo 8–10 DW · Team 4–5 DW)

> **Status:** 🚧 Implemented, migration pending — admin auth/RBAC/audit, dashboard, catalog CRUD, inventory, media library, pages/blocks, homepage, menus/footer, blog, publishing workflow/revisions, redirects, and public CMS routes are built. Apply `npm run db:migrate` and `npm run db:seed-admin` before using the admin panel.

- **Objectives:** run the site without code changes.
- **Inclusions:** admin auth + RBAC + audit log; dashboard foundation (real data); product/category/brand/attribute management; inventory + movements; media library; pages/blocks; homepage management; menus/footer; blog; publish workflow (draft/publish/schedule/preview/revisions); redirects.
- **Exclusions:** payments, coupons, AI, analytics.
- **Acceptance:** an authorized product manager can create a product, category, page, and menu item, schedule publication, and see every sensitive change in the audit log.
- **Risks:** RBAC over-engineering — start with 5–6 roles and additive permissions.

### Phase 3 — E-Commerce Operations (Solo 8–10 DW · Team 4–5 DW)

- **Objectives:** real, reliable purchases.
- **Inclusions:** cart (guest + persistent); checkout; customer accounts (phone OTP/email); addresses; orders + state machine; **one** payment gateway behind the abstraction; shipping methods; coupons; inventory reservation; refund/return workflows; transaction logging; webhook idempotency.
- **Acceptance:** end-to-end test purchase completes with a sandbox gateway, duplicate callbacks are handled, order states are consistent, inventory never goes negative.
- **Risks:** Iranian gateway quirks and callbacks; sandbox vs. production behavior.

### Phase 4 — Advanced SEO System (Solo 4–6 DW · Team 2–3 DW)

- **Objectives:** structured, measurable SEO workflow.
- **Inclusions:** full per-page metadata workspace; structured data completeness; sitemap/robots management; redirect manager; internal-link tools; GSC integration; SEO audit dashboard; indexation policy enforcement.
- **Acceptance:** every public page type has an SEO workspace; sitemap + structured data validate; audits flag real issues.
- **Risks:** over-reliance on AI for keyword data (explicitly avoided).

### Phase 5 — Analytics & Business Intelligence (Solo 4–5 DW · Team 2–3 DW)

- **Inclusions:** event taxonomy implementation; first-party tracking; page/product/search analytics; e-commerce funnels; conversion reporting; attribution; dashboards; exports; privacy/retention controls.
- **Acceptance:** every metric has a documented formula; purchase data reconciles with orders; no duplicate events.
- **Risks:** event duplication, performance of event writes (mitigated by batching).

### Phase 6 — AI Administration System (Solo 5–7 DW · Team 3–4 DW)

- **Inclusions:** provider abstraction + secure config; content/SEO assistants; keyword clustering; content briefs; FAQ generation; quality checks; internal-link suggestions; usage/cost monitoring; human approval.
- **Acceptance:** assistants produce editable drafts; spend limits enforced; usage is attributable per feature.
- **Risks:** provider access from the market; cost overrun (mitigated by hard caps).

### Phase 7 — Customer-Facing AI Assistant (Solo 6–8 DW · Team 3–4 DW)

- **Inclusions:** chat UI; page-aware context; knowledge ingestion + RAG; live price/stock lookup; conversation storage; lead capture; admin conversation management; handoff; feedback; quality monitoring; Telegram bot + lead forwarding + AI-conversation summaries delivered to the right staff.
- **Acceptance:** assistant answers grounded catalog questions with citations, refuses to invent facts, captures leads with consent, every conversation is visible in admin, and a captured lead (or handoff request) produces a Persian summary delivered to the configured Telegram chat within minutes.
- **Risks:** hallucination; prompt injection; retrieval quality (mitigated by grounding rules + evals).

### Phase 8 — Advanced Intelligence & Automation (Solo 4–6 DW · Team 2–3 DW)

- **Inclusions:** segmentation; automated notifications (orders, low stock, reviews, SEO issues) via email/SMS/Telegram/WhatsApp; scheduled reports; unanswered-question analysis; abandoned-cart recovery; CRM workflows; bot → admin two-way handoff replies; optional WhatsApp Business bridge.
- **Acceptance:** recurring tasks run unattended and are observable/retryable; notifications and AI summaries reach the correct staff by role/topic, and bot replies update the conversation/lead in admin.
- **Risks:** notification spam (mitigated by preference controls).

### Phase 9 — Optimization & Scale (Solo 3–4 DW · Team 2 DW)

- **Inclusions:** performance pass (CWV budget); DB optimization; security audit; load testing; retrieval evals; SEO performance review; backup/restore drills; monitoring; production readiness review.
- **Acceptance:** load targets met; backup restore verified; security findings remediated.
- **Risks:** late discovery of scale bottlenecks (mitigated by index/partitioning from earlier phases).

### Totals

| Scenario | DW total | Calendar estimate (full scope) |
|---|---|---|
| Solo developer | ~50–67 DW | 12–15 months |
| Small team (2 devs + design/QA) | ~26–38 DW | 7–9 months |

MVP (Phases 1–3 core, trimmed) is the realistic first launch — see Deliverable 14.

---

## Deliverable 12 — Cost & Infrastructure Plan

Prices are indicative and **must be verified**; Iranian-market availability, sanctions, and payment channels affect every line item.

### Initial (one-time)

| Item | Est. range | Notes |
|---|---|---|
| Domain + SSL | low, fixed | `.com`/`.ir` |
| Design pass (optional freelance) | low–mid | reuse existing direction to reduce cost |
| Development (per Deliverable 11) | dominates | the real "cost" is engineer time |

### Recurring (monthly)

| Item | Est. tier | Notes |
|---|---|---|
| Hosting (VPS, self-hosted Node + Postgres) | low–mid | host-agnostic design makes this viable |
| **or** Vercel + Supabase + Storage | low–mid | depends on reachability from market |
| PostgreSQL (+pgvector) | low | bundled with Supabase or VPS |
| Object storage + CDN | low–mid | Supabase Storage / ArvanCloud / MinIO |
| SMS provider (Kavenegar/Melipayamak) | usage-based | per-message |
| Telegram Bot API | free | hosting only; bot token via BotFather |
| WhatsApp Business Platform (optional) | usage-based | conversation-based pricing via official BSP |
| Payment gateway | per-transaction % | Zarinpal/Zibal/IDPay |
| AI provider | usage-based | hard monthly cap enforced in-app |
| Error/uptime monitoring | low | Sentry or self-hosted |
| Email (transactional) | low | SES-compatible or local provider |

**Cost controls:** AI spend caps, storage lifecycle rules, analytics retention pruning, and image optimization are architectural features (not ops afterthoughts). No paid service is introduced without a documented reason and alternative.

---

## Deliverable 13 — Risk Register

| # | Risk | Category | Impact | Likelihood | Mitigation | Priority |
|---|---|---|---|---|---|---|
| 1 | Next.js 16 breaking changes misapplied | Technical | High | Med | Read bundled docs; spike in Phase 0 | High |
| 2 | Persian search quality poor | Product | High | Med | Normalization + pg_trgm first; Typesense fallback | High |
| 3 | Iranian payment gateway callbacks unreliable | Integration | High | Med | Idempotency, re-query on uncertainty, state machine | High |
| 4 | AI hallucination in product answers | AI/Safety | High | Med | RAG grounding, live lookups, "I don't know" policy, evals | High |
| 5 | Prompt injection via retrieved content | Security | High | Med | Treat content as data; sandboxed prompts; moderation | High |
| 6 | Supabase/LLM access restricted from market | Operational | High | Med | Self-hosted Postgres fallback; provider abstraction | High |
| 7 | Money/currency bug (Rial vs Toman) | Data integrity | High | Low | Integer Rial canonical + display converter | High |
| 8 | Scope creep / building everything at once | Delivery | High | High | Strict phasing + MVP definition | High |
| 9 | Analytics double-counting | Data | Med | Med | Taxonomy-first, server-side authoritative events | Med |
| 10 | Facet URL index bloat | SEO | Med | Med | Indexation policy + canonical + noindex rules | Med |
| 11 | Admin RBAC over-engineering slows delivery | Delivery | Med | Med | Start with 5–6 roles | Med |
| 12 | Cost overrun on AI | Cost | Med | Med | Hard caps, usage dashboard | Med |
| 13 | Solo-developer burnout / single point of failure | Delivery | High | High | Scenario B staffing; docs + tests as insurance | High |
| 14 | Event table growth degrades DB | Technical | Med | Med | Partitioning + aggregation + retention | Med |
| 15 | Third-party outage blocks core shop | Reliability | High | Low | Commerce path independent of AI/analytics | High |
| 16 | Telegram/WhatsApp delivery fails or bot blocked | Integration | Med | Low | Outbox with retry + status; admin dashboard fallback | Med |
| 17 | PII leaks into bot summaries/chats | Privacy/Security | High | Low | Summaries exclude non-volunteered PII; channel secrets server-side; staff chat bindings RBAC-gated | High |

---

## Deliverable 14 — MVP Definition

**The smallest useful production release:**

- **Included:** Phase 1 storefront (homepage, category pages, product pages, search, SEO basics) + Phase 2 focused admin (products, categories, attributes, inventory, media, basic pages, RBAC-lite, audit log) + Phase 3 core commerce (cart, checkout, customer accounts, orders, **one** payment gateway, inventory reservation).
- **Postponed:** coupons, reviews/wishlist/comparison, advanced SEO tooling, GSC, analytics dashboards (beyond a minimal order/revenue counter), all AI features, automation/notifications (except order status email/SMS), multi-warehouse, i18n.

**MVP exit criteria:** a real customer can browse a Persian RTL catalog, search, add to cart, pay via one gateway, receive order confirmation; staff can manage the catalog, inventory, and orders with a full audit trail; every public page is crawlable with correct canonical + structured data.

**MVP estimate:** Solo ≈ 4–5 months; Team ≈ 2.5–3.5 months.

---

## Deliverable 15 — Implementation Backlog (Phase 0 + Phase 1)

Small, independently shippable tasks. Order respects dependencies.

**Phase 0**
1. Read `node_modules/next/dist/docs/` (routing, caching, fonts, dynamic rendering) and record version-specific decisions.
2. Write DB schema v1 (Drizzle migrations) for catalog + seo_meta + profiles/roles.
3. Spike Supabase Auth (phone OTP via chosen SMS provider) and RLS policies.
4. Spike one payment gateway sandbox and one SMS provider sandbox.
5. Spike pgvector chunking + retrieval on seeded product data.
6. Set up CI (lint + typecheck + build) and a staging environment.

**Phase 1**
7. Fix audit defects: metadata (`lang="fa" dir="rtl"`, real title), theme bug, dead links, `TopSales` placeholder, `<a>`→`Link`.
8. Establish `src/services` + `src/repositories` skeleton with catalog + seo services.
9. Seed pipeline: real categories (بخاری، کولر آبی، اسپیلت، پکیج، رادیاتور، حوله خشک‌کن), attributes, brands, products from the brief's product focus.
10. Product listing page with server-side pagination/sort.
11. Product detail page: gallery, variants, specs table, price display (Rial→Toman), stock status, structured data.
12. Category page: intro, configurable filters, breadcrumbs, pagination.
13. Search: Persian normalization (ZWNJ, ی/ي, ک/ك, diacritics), autocomplete, no-result capture.
14. Homepage: data-driven sections (banners, categories, featured/best-sellers) fed from CMS.
15. SEO: `sitemap.ts`, `robots.ts`, canonical, per-entity metadata, not-found/loading/error pages.
16. Responsive pass + first performance budget check.
17. Unit tests for `toFarsiNumber`-style utilities, money conversion, normalization, and catalog queries.

---

## Appendix A — Additional Features Evaluation (brief §14)

| Feature | Value | Complexity | Phase | Verdict |
|---|---|---|---|---|
| Product comparison | Med | Low | 8 | Nice-to-have (attributes make it cheap) |
| Recently viewed | Low | Low | 5/8 | Nice-to-have |
| Wishlist | High | Low | 3 | Should-have (retention) |
| Back-in-stock / price-drop alerts | High | Med | 8 | Should-have (depends on notifications) |
| Reviews + verified badge | High | Med | 3/8 | Must-have eventually; MVP-lite |
| Coupons/promotions | High | Med | 3 | Should-have |
| Bundles / frequently-bought / cross-sell | Med | Med | 8 | Nice-to-have |
| Q&A section | High | Low | 3 | Should-have |
| Support ticketing | Med | High | Future | Future |
| Redirect manager / broken-link monitor | High | Low | 2/4 | Must-have |
| Editorial calendar | Med | Low | 2 | Should-have |
| Product import/export | High | Med | 2 | Should-have |
| Abandoned-cart recovery | Med | Med | 8 | Nice-to-have |
| AI weekly reports | Med | Med | 8 | Nice-to-have |
| Multi-language/currency/warehouse | — | High | Future | Future (architecture stays ready) |

---

## Appendix B — Decisions & Assumptions Log

- **Naming:** the brief's "Homeyar" is re-branded **Tasisat Markazi (تاسیسات مرکزی)** throughout; the business remains heating/cooling equipment e-commerce.
- **Currency:** canonical storage is integer Rial; Toman is a display-only conversion (÷10). Assumption: the business prices in Toman/Rial and this must be confirmed with the operator before go-live.
- **Hosting:** designed host-agnostic (Vercel *or* self-hosted VPS). Assumption to confirm: whether Vercel/Supabase are reachable and payable from the operator's location.
- **Search:** Postgres-native first. Assumption: catalog size stays under ~100k products in the first 18 months; Typesense/MeiliSearch is the documented scale path.
- **AI providers:** OpenAI-compatible + Anthropic + Google adapters. Assumption: a provider is reachable from the operator's network; if not, a self-hosted open model behind the same adapter is the fallback (the abstraction makes this a config change).
- **Analytics:** first-party Postgres events. Assumption: event volume < ~1M/day initially; columnar store is the scale path.
- **Payments:** Zarinpal as the first gateway behind the abstraction; Zibal/IDPay/NextPay as configurable additions. Assumption to confirm with the operator.
- **SMS:** Kavenegar/Melipayamak-style Iranian providers behind the abstraction. Assumption to confirm.
- **Messaging bridge:** Telegram Bot API is the primary channel (free, first-class Bot API, webhook). WhatsApp is optional and requires an official Business Platform provider; it uses conversation-based pricing. Assumption to confirm: whether the operator prefers Telegram, WhatsApp, or both, and which staff groups receive which notifications.
