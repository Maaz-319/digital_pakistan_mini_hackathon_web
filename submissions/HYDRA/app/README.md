# HisaabHub

**Financial management and agricultural intelligence for Pakistan.**

HisaabHub brings two worlds into one workspace:

- **Personal Finance Hub** for households: income, expenses, categories, budgets, savings goals and reports.
- **Dehat** for farmers and rural entrepreneurs: farms, land records, crops, farming costs, sales, buyers, received and outstanding payments, mandi-rate intelligence and a researched agricultural investment explorer.

The Urdu word *hisaab* (حساب) means account or reckoning. HisaabHub's mission is to support financial awareness, agricultural market transparency and economic self-reliance for urban and rural users in Pakistan.

---

## The most important rule: no invented data

Business-data tables start **empty**. HisaabHub never ships or displays fabricated mandi prices, opportunities, farm records, transactions, yields, profits or dashboard statistics.

- Every number comes from a stored record or from arithmetic over stored records.
- Agricultural prices appear only after collection from a configured source **and** administrator verification.
- Opportunities appear only when supported by a collected article with a real URL and publication date.
- If data is unavailable, the interface says so plainly.

Geography (province → district → tehsil) is reference data imported from a documented public dataset, and research categories are configuration. Neither is business data.

---

## Feature summary

| Area | What works |
|---|---|
| Authentication | Registration, login, logout, scrypt password hashing, server-side sessions, CSRF protection, per-user data isolation, password change |
| Personal finance | Transactions (income/expense), auto-managed categories, monthly budgets with actual spending comparison, savings goals with contributions, monthly reports and charts |
| Dehat | Multiple farms, land records, crops and seasons, expenses by category, sales, partial payments, outstanding balances, net profit vs cash position |
| Mandi Rates | Source-backed price records, reporting date and collection timestamp kept separate, stale warnings, market comparison only within compatible groups, verification queue |
| Investment Explorer | Province → district → tehsil → opportunities, coverage evidence per location, explicit tehsil/district/province/national matching, mandatory honest empty state |
| Research engine | Registered-source collection, RSS/JSON/HTML/search-provider collectors, conservative extraction, dedupe, evidence trail, 12-hour scheduler with advisory locking, persistent jobs and coverage logs |
| Administration | Real system status, source configuration, schedule control, manual research trigger, mandi review, job history |
| Calculator | Assumption-based investment estimate, clearly separated from documented opportunities |
| Security | Parameterized SQL, ownership-enforced composite foreign keys, CSP and security headers, origin checks, rate-limited auth, secrets only in server environment |

---

## Technology

- **Frontend:** HTML5, CSS3, vanilla JavaScript (ES modules + hash router). No React, Next.js or Bootstrap.
- **Design system:** agricultural-fintech HYDRA-style layout with forest-green sidebar, light green-tinted canvas, white data cards and pastel accents. Self-hosted `Inter` (body) and `Poppins` (display) `woff2` files are served from `public/assets/fonts/` only (no CDN; CSP `font-src 'self'`).
- **Backend:** Node.js + Express.
- **Database:** PostgreSQL.
- **Background research:** In-process scheduler or a standalone worker process (`npm run worker`), with PostgreSQL advisory locks and persistent job records.

---

## Quick start

Requirements: **Node.js 20+** and **PostgreSQL 14+**.

```bash
# 1. Install dependencies
npm install

# 2. Create the database (example)
createdb -O your_role hisaabhub

# 3. Configure environment
cp .env.example .env
#    edit .env: DATABASE_URL, APP_ORIGIN, SESSION settings

# 4. Create the schema and configuration
npm run db:migrate
npm run db:seed-config
npm run geo:import

# 5. Create the first administrator
npm run admin:create -- --email admin@example.com --password "A-strong-password1" --name "Administrator"

# 6. Run
npm start
```

Open <http://localhost:3000>, sign in as the administrator, and use **System Status** to configure research sources. Until sources are configured, Mandi Rates and the Explorer honestly show that no data has been collected.

Full instructions, including production deployment: **[docs/SETUP.md](docs/SETUP.md)**.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm start` | Start the API + frontend + in-process research scheduler |
| `npm run dev` | Same, with file watching |
| `npm run worker` | Run only the research worker (no HTTP) |
| `npm run db:migrate` | Apply pending SQL migrations |
| `npm run db:status` | Show applied/pending migrations |
| `npm run db:seed-config` | Seed research topic categories (configuration only) |
| `npm run geo:import` | Import bundled geography reference data (upsert only) |
| `npm run admin:create` | Create (or `--promote`) an administrator |
| `npm run research:run` | Run one research cycle in the foreground |
| `npm test` | Full unit + integration suite |
| `npm run check` | Syntax-check every JavaScript file |

---

## Project layout

```
HisaabHub/
  server/               Express API, services, research engine, scheduler
    routes/             HTTP endpoints (thin validation + service calls)
    services/           Business logic and SQL
    research/           Collectors, extractors, pipelines, runner, scheduler
    middleware/         Auth, CSRF, security headers, rate limiting, errors
    db/                 PostgreSQL pool
  db/
    migrations/         Ordered SQL schema migrations
    migrate.js          Transactional migration runner
    seed-config.js      Configuration-only seed
    import-geography.js Reference-data importer
  data/
    geography/          Bundled OCHA-derived snapshot + provenance
    config/             Research categories
  public/               Frontend SPA (HTML/CSS/ES modules)
  tests/                Unit and integration tests
  docs/                 Architecture, setup, data collection, security, acceptance tests
  scripts/              Admin bootstrap, research CLI, syntax check
```

---

## Configuration

All configuration is environment-based; see [.env.example](.env.example). API keys are read on the server and are never sent to the browser.

Research sources are **not** hardcoded. An administrator registers each source (type, purpose, URL, parser configuration, credential variable) in System Status. Credentials themselves live only in the server environment.

---

## Testing

The integration tests use a separate database:

```bash
createdb -O your_role hisaabhub_test
npm run db:migrate        # with DATABASE_URL pointing at hisaabhub_test
npm run db:seed-config
npm run geo:import
npm test
```

The suite covers authentication and CSRF, per-user isolation, finance arithmetic, farm sales/payments/outstanding, overpayment rejection, mandi provenance and compatible-only comparison, explorer tehsil separation, mandatory empty states, and a full research cycle against a local fixture feed (including a second cycle that proves history is preserved without duplicates).

See **[docs/ACCEPTANCE_TESTS.md](docs/ACCEPTANCE_TESTS.md)**.

---

## Honest limitations

- The only implemented search provider is **Brave Search**; others are reported as unsupported rather than simulated.
- Mandi prices are stored as **pending** and require administrator verification before they are shown.
- Free-text mandi extraction is intentionally conservative: it needs a configured fixed market, a crop vocabulary, an explicit unit and an explicit date. Structured JSON/HTML table sources are more reliable.
- Opportunity research covers only **registered sources** that were actually checked; the UI never claims internet-wide coverage.
- Email verification, password reset and multi-factor authentication are not implemented yet.
- The in-memory auth rate limiter is suitable for one server process; a shared store is needed for multiple instances.
- Research quality depends on the sources and parser configuration an administrator provides. The system is transparent about coverage and failures rather than filling gaps.

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Setup and deployment](docs/SETUP.md)
- [Data collection](docs/DATA_COLLECTION.md)
- [Security](docs/SECURITY.md)
- [Acceptance tests](docs/ACCEPTANCE_TESTS.md)
- [Geography provenance](data/geography/SOURCE.md)

Built for Pakistan. Amounts are in PKR; the application timezone is Asia/Karachi.
