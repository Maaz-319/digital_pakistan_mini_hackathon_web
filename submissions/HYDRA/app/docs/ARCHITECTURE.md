# Architecture

## Overview

HisaabHub is a modular monolith:

```
Browser (vanilla JS SPA)
   │  fetch JSON (same origin, session cookie + CSRF header)
   ▼
Express API (server/app.js)
   ├─ middleware: security headers → request log → JSON → session → CSRF
   ├─ routes:      thin HTTP validation and status codes
   ├─ services:    business rules and parameterized SQL
   └─ research:    collectors → extractors → pipelines → runner → scheduler
   ▼
PostgreSQL (schema in db/migrations)
```

The research scheduler runs inside the API process by default, or in a separate
worker process. It never depends on a browser being open.

## Directory map

| Path | Responsibility |
|---|---|
| `server/index.js` | Process entry: HTTP server, scheduler, graceful shutdown |
| `server/app.js` | Express app assembly (exports the app for tests) |
| `server/config.js` | Environment parsing, secret-free configuration summary |
| `server/db/pool.js` | PostgreSQL pool, transactions, health/schema checks, DATE parsing |
| `server/lib/` | Errors, validation, logger, passwords, tokens/cookies, date helpers |
| `server/middleware/` | Session auth, CSRF, rate limiting, headers, error handler |
| `server/routes/` | HTTP layer only |
| `server/services/` | Domain logic: auth, finance, farms, geography, mandi, opportunities, research, status, settings |
| `server/research/` | Collection and intelligence engine |
| `db/migrations/` | Ordered, transactional schema migrations |
| `public/js/views/` | One ES module per main section |
| `tests/` | Unit and integration tests against a `*_test` database |

## Request lifecycle

1. Security headers (CSP, nosniff, frame denial, referrer policy, HSTS when secure).
2. API request logging with a request id.
3. JSON body parsing (256 KB limit).
4. Session resolution: cookie → SHA-256 token hash → active session + active user.
5. Route-level `requireAuth` / `requireAdmin`, then CSRF check for writes.
6. Validation (`server/lib/validate.js`) with field-level errors.
7. Service call using parameterized SQL.
8. Central error handler: known `AppError`s keep their message; PostgreSQL
   integrity errors map to 409/422; connection errors map to 503; unknown errors
   become a generic 500 and are logged server-side only.

## Authentication and authorization

- Passwords: **scrypt** (N=16384, r=8, p=1, 64-byte key, random 16-byte salt),
  stored as `scrypt$N$r$p$salt$hash`; verification uses `timingSafeEqual`.
- Sessions: opaque 256-bit token in an `HttpOnly`, `SameSite=Lax` cookie;
  only the SHA-256 hash is stored in `sessions`. Sessions expire after
  `SESSION_TTL_DAYS` and are revoked on logout or password change.
- CSRF: per-session token returned to the authenticated SPA and required in
  `X-CSRF-Token` for state-changing requests; a present-but-foreign `Origin` is
  rejected.
- Per-user isolation is enforced in two layers: every query filters by
  `user_id`, and child tables use composite foreign keys such as
  `(farm_id, user_id) REFERENCES farms(id, user_id)` so the database itself
  rejects cross-user references.

## Database schema groups

| Group | Tables |
|---|---|
| Geography | `provinces`, `districts`, `tehsils`, `reference_data_imports` |
| Identity | `users`, `sessions` |
| Personal finance | `finance_categories`, `finance_transactions`, `finance_budgets`, `savings_goals`, `savings_goal_contributions` |
| Dehat | `farms`, `land_records`, `crops`, `crop_expenses`, `crop_sales`, `crop_payments` |
| Research runtime | `research_jobs`, `research_schedule`, `admin_settings` |
| Sources | `research_sources`, `collected_articles`, `search_queries` |
| Mandi | `mandi_markets`, `mandi_prices`, view `mandi_latest_prices` |
| Opportunities | `opportunity_categories`, `agricultural_projects`, `investment_opportunities`, `opportunity_locations`, `opportunity_evidence`, `verification_records`, `opportunity_financial_estimates`, `opportunity_versions` |
| Coverage | `research_coverage_logs` |

Migrations contain no business rows. The only seeded configuration is the
research-topic categories (`npm run db:seed-config`) and geography (import).

### Design decisions

- **Hierarchy integrity in SQL.** `districts` has `UNIQUE (id, province_id)` and
  `tehsils` has `UNIQUE (id, district_id)`. Farms, markets and opportunity
  locations reference those composite keys, so a tehsil from another district
  cannot be stored.
- **Money as NUMERIC.** Amounts are `NUMERIC(14,2)` and travel as decimal
  strings in JSON to avoid floating-point loss.
- **Sales are not payments.** `crop_sales.total_amount` is the sale value,
  `crop_payments` records money received, and outstanding is their difference.
  A BEFORE INSERT/UPDATE trigger locks the sale row and rejects overpayment even
  under concurrent requests.
- **Calendar dates.** The pg DATE parser returns the raw `YYYY-MM-DD` string to
  avoid UTC day shifts in JSON.
- **Verification is a gate.** `mandi_prices.verification_status` starts as
  `pending`; only verified rows are exposed to normal users.
- **History is preserved.** Collected articles are unique by
  `(canonical_url, content_hash)`; prices by a content-derived `dedupe_key`;
  opportunities keep evidence rows and a version snapshot table for updates.

## Research engine

```
scheduler (every 30 s tick)
  └─ pg_try_advisory_lock('hisaabhub:research')   ← one runner across processes
      └─ claim pending job (FOR UPDATE SKIP LOCKED)
          └─ runner.executeJob
              ├─ load enabled sources by purpose
              ├─ mandi pipeline       (JSON / HTML table / free text)
              ├─ opportunity pipeline (RSS / JSON / HTML / search)
              ├─ coverage logs per source and per location query
              ├─ source availability updates
              └─ job status: completed | partial | failed
```

- A scheduled job is created every `interval_hours` (default 12).
- A job is **completed** only if every source run succeeded, **partial** if some
  failed, and **failed** if every source run failed. A job with zero enabled
  sources is recorded as `partial` with an explicit error summary.
- Heartbeats update per source; abandoned jobs older than 30 minutes are
  recovered as `failed`, never as success.
- Manual jobs are queued by administrators and claimed by the same loop.

### Collection

Sources are rows in `research_sources` with a type (`rss`, `json_api`, `html`,
`search_provider`, `manual`), a purpose (`mandi`, `opportunity`, `both`), a base
URL and parser configuration. Nothing is preloaded.

- RSS is parsed with `rss-parser`.
- JSON APIs use a configurable `itemsPath` and field mapping.
- HTML pages use configurable item/title/link/date/summary selectors.
- Search uses Brave's Web Search API with a server-side key.

Every fetch has a timeout and bounded retries. Failed sources are recorded with
their error, consecutive failure count and coverage status `source_unavailable`.

### Extraction and classification

- **Location matching** is deterministic against the imported hierarchy. A
  tehsil name shared by multiple districts is only resolved when the district is
  also named. A tehsil that shares its district's name (e.g. Sheikhupura) is
  treated as the broader district rather than claiming tehsil specificity.
- **Agriculture relevance** requires a known agricultural term.
- **Publication dates** must come from the source feed or the article's own
  metadata; relative phrases like "3 days ago" are never converted into dates.
- **Money extraction** requires an explicit PKR marker and a nearby financial
  concept. Otherwise no estimate is stored.
- **Classification** uses conservative rules. Old items (> 2 years) become
  historical. `active_business` requires explicit active wording and recency.
  Nothing is marked active merely because it was found online.
- **Dedupe** uses canonical URLs, content hashes, price content keys, and a
  normalized-title + location + date-window check for opportunities.
- **Confidence** is a documented heuristic for research triage, not a market
  fact.

### Explorer matching

For a selected tehsil:

| Row included | Displayed level |
|---|---|
| `location.tehsil_id = selected` | Tehsil verified |
| `location.coverage_level = 'district' AND district_id = selected district` | District relevant |
| `location.coverage_level = 'province' AND province_id = selected province` | Province relevant |
| `location.coverage_level = 'national'` | National opportunity |

A Muridke-specific row can never match Sharaqpur because the tehsil id differs.
This is covered by an integration test.

Coverage status for the location is derived from the latest relevant research
coverage logs:

| Derived status | Meaning |
|---|---|
| Research completed | Sources were checked and records were produced |
| Research partially completed | Some sources failed or coverage is mixed |
| No relevant opportunity found | Sources completed but produced nothing relevant |
| Source unavailable | Every checked source failed |
| Research pending | No coverage evidence exists yet |

"No opportunity found" is explicitly presented as different from "no
opportunity exists".

## Frontend

A hash-routed SPA in vanilla ES modules:

- `app.js` boots `/api/auth/me`, mounts the auth screen or the application
  shell, and dispatches routes.
- Each route renders into `#view-root`; a generation token prevents a slow
  response from overwriting a newer page.
- Views fetch only what they display, show loading/error/empty states, and
  escape every dynamic value inserted as HTML.
- Charts are hand-built SVG generated from passed-in arrays; empty arrays
  produce no chart at all.
- No external fonts, CDN scripts or trackers. CSP allows only same-origin
  scripts.

## Scaling notes

- The advisory lock supports multiple app/worker processes on one database.
- The rate limiter is in-process; use a shared store when running several API
  instances.
- Research is I/O-bound; collection volume is bounded by configured sources and
  `RESEARCH_MAX_QUERIES`.
- All timestamps are `TIMESTAMPTZ`; the application formats them in
  `Asia/Karachi`.
