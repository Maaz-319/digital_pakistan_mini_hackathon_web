# HisaabHub

## Quaid's principle

**Hard work, self-reliance, and fair economic opportunities**

HisaabHub turns scattered financial and agricultural information into practical, locally useful tools. It helps users record and understand their own accounts, plan farms and investments, and inspect source-backed mandi and opportunity information instead of depending on guesswork or unverified claims.

We follow these principles by keeping data honest: the system starts empty, never invents prices or opportunities, and clearly labels missing or pending information.

## The problem

Households, small farmers, and rural entrepreneurs in Pakistan often manage money across notebooks and informal records. They may not have a clear view of income, expenses, savings, farm costs, crop payments, or outstanding balances.

Agricultural decisions are also difficult because mandi prices and investment opportunities are fragmented across locations and sources. Prices may be outdated, and unofficial claims may not identify a source or a reporting date. Users need a private planning workspace and a transparent way to assess agricultural opportunities.

## Our solution

HisaabHub is a financial and agricultural intelligence platform built as a web app.

- **Personal Finance:** tracks income and expenses, categories, monthly budgets, savings goals, contributions, reports, and charts.
- **Farm Management:** records farms, land, crops, farming expenses, crop sales, payments received, and outstanding balances.
- **Mandi Rates:** stores collected, source-linked crop prices with reporting dates and verification status.
- **Investment Explorer:** narrows opportunities by province, district, and tehsil while showing evidence and coverage.
- **Investment Calculator:** performs calculations from assumptions the user enters.
- **Administration:** lets administrators register research sources, run jobs, review mandi prices, and monitor system status.

The app uses a responsive, hash-routed interface and a Node.js/Express API backed by PostgreSQL. Research and market data are collected only from configured sources and are never fabricated.

## Who benefits

- Households that want to organise personal finances and savings.
- Small and medium farmers that need to record farm costs and crop payments.
- Rural entrepreneurs comparing agricultural opportunities.
- Judges and administrators who need visible evidence, verification, and honest empty states.

## How to test it

### Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer

### Setup

From `submissions/HYDRA/app`:

```bash
npm install

# Create the database and role; update .env.example values as needed
cp .env.example .env
npm run db:migrate
npm run db:seed-config
npm run geo:import

# Create an administrator account
npm run admin:create -- --email admin@example.com --password "A-strong-password1" --name "Administrator"

npm start
```

Open **http://localhost:3000**. Register an ordinary account through the sign-in page or sign in with the administrator account created above.

### Recommended judge walkthrough

1. Register or sign in.
2. Open **Personal Finance**, create a transaction, budget, or savings goal, and then open Reports.
3. Open **Farm Management**, add a farm and record crops, expenses, sales, and payments.
4. Open **Mandi Rates** and try the crop, province, district, and market filters.
5. Open **Dehat Investment Explorer**, select Punjab → Sheikhupura → Muridke, and observe source or coverage states.
6. Open **Investment Calculator** and enter investment, monthly cost, and expected profit assumptions.
7. As an administrator, open **System Status** to configure sources, scheduling, and mandi verification.

On a fresh database, personal, mandi, and opportunity records are intentionally empty. Create your own personal/farm records, and configure research sources before collection content will appear.

### Tests

With a separate database ending in `_test`:

```bash
npm run db:migrate
npm run db:seed-config
npm run geo:import
npm test
npm run check
```

The test suite includes authentication, per-user isolation, finance, farm payments, mandi provenance, location separation, empty states, and research deduplication. Full setup and acceptance details are in [docs/SETUP.md](app/docs/SETUP.md) and [docs/ACCEPTANCE_TESTS.md](app/docs/ACCEPTANCE_TESTS.md).

## Credits

- **Runtime:** Node.js, Express, PostgreSQL, `pg`, `dotenv`, `cheerio`, and `rss-parser`
- **Frontend:** Vanilla HTML, CSS, and JavaScript ES modules; no frontend framework or CDN dependencies
- **Icons and graphics:** Project-hosted SVG assets in `app/public/assets`
- **Fonts:** Project-hosted Poppins and Inter variable WOFF2 files
- **Geography:** Bundled province, district, and tehsil reference snapshot documented in [app/data/geography/SOURCE.md](app/data/geography/SOURCE.md)
- **Research:** Configurable RSS, JSON, HTML, and Brave Search providers
