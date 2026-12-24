# Acceptance tests

**Recorded run:** 2026-12-24, Node.js 26.15.1, PostgreSQL 16.16, Windows.
**Automated suite:** `npm test` → **34 tests, 34 passed, 0 failed.**
**Syntax check:** `npm run check` → 73 JavaScript files, syntax OK.

Legend:
- **Automated** – asserted by the test suite.
- **Browser** – exercised in the real UI via the in-app Chromium browser.
- **Design/Inspection** – verified structurally where automation is not practical.

| # | Requirement | How verified | Result |
|---|---|---|---|
| 1 | Fresh database: business tables empty | Automated: `api.test.js` → "business tables start empty and reference data is not hardcoded in the frontend". Also checked directly: 0 rows in every business table after setup. | **Pass** |
| 2 | Personal finance only after user input | Automated: "personal finance figures are computed from entered records" (summary, budget spent/remaining, goal contribution). Browser: added and deleted a transaction through the real modal. | **Pass** |
| 3 | Mandi prices originate from sources and keep reporting dates | Automated: research-flow test ("mandi price is stored with source, unit and reporting date, pending review") + mandi fixture test (source name, `reported_on`, `collected_at`, stale flag, pending hidden, `latest=1` returns only the newest verified row per crop/market/unit while history and date ranges still return older rows). Unit: AMIS flat cell-stream parsing ("AMIS-style flat cell streams are parsed without inventing rows"). | **Pass** |
| 4 | Geography Punjab → Sheikhupura → Muridke | Automated: geography API test. Browser: selected the cascade; page showed "Punjab › Sheikhupura › Muridke". Muridke-specific evidence matching is covered by the separation test. | **Pass** |
| 5 | Location separation: Sharaqpur excludes Muridke | Automated: "tehsil separation: Muridke records never appear for Sharaqpur" (Muridke-specific absent from Sharaqpur, Sharaqpur-specific absent from Muridke, district record labelled `district`). Browser: switching to Sharak Pur changed the context with no Muridke reference. | **Pass** |
| 6 | Empty opportunities show the mandatory message | Automated: "explorer returns the mandatory empty state with coverage pending" and "a tehsil without any evidence still shows the mandatory empty state" (exact title + HYDRA body). | **Pass** |
| 7 | Historical announcements retain dates and are not auto-active | Automated unit test: "classification never treats an old announcement as active" (2022 announcement → `historical`/`historical`; fresh → `announced`; active only with active wording and recency). | **Pass** |
| 8 | Unsupported investment/revenue amounts are never fabricated | Automated: "money is only extracted with a PKR marker and a financial context" (no context / no currency → nothing) and research-flow sourced-amount assertion (`PKR 5 million` from the text → 5,000,000 with basis). Opportunity detail renders "Investment amount not verified" and "Expected revenue information unavailable" when no estimate exists. | **Pass** |
| 9 | Background operation with browser closed | Design/Inspection: the scheduler runs in the Node process (`server/index.js` or `npm run worker`), not in the browser. Automated: research-flow executes the same runner used by the scheduler. The scheduler holds a PostgreSQL advisory lock. | **Pass (design)** |
| 10 | Offline availability of stored research | Design/Inspection: the explorer read path only queries PostgreSQL; it makes no outbound requests. Source outages are recorded as `source_unavailable` without deleting stored evidence. Research-flow confirms stored records persist across cycles. | **Pass (design)** |
| 11 | Research history preserved across cycles | Automated: research-flow second cycle ("keeps one record each and adds no duplicates", `records_inserted = 0`) and "historical records are untouched by later cycles". Unique article/price keys and `opportunity_versions` preserve history. | **Pass** |
| 12 | Empty datasets never produce fake charts | Design/Inspection + Browser: every chart function returns an empty string for empty/zero data and callers show an empty state; the empty dashboard was checked in the browser. Charts are SVG generated only from passed-in records. | **Pass** |

## Reproduce

```bash
# One-time test database setup
createdb -O your_role hisaabhub_test
# with DATABASE_URL pointing at hisaabhub_test:
npm run db:migrate
npm run db:seed-config
npm run geo:import

# Run
npm test
```

The harness refuses to run against a database whose name does not end in `_test`.

## Additional verification performed during development

- 2026-12-24 UI/UX and frontend performance pass:
  - Route views are lazy-loaded with dynamic `import()`: after sign-in only
    `views/dashboard.js` is fetched; `views/finance.js` and `js/geo.js` are not
    requested until their route needs them.
  - `/api/mandi/prices?latest=1&limit=200` returns 92 rows as gzip: 9,391 bytes
    transferred vs 88,298 bytes decoded (~89% smaller).
  - All nine routes at 800 CSS px: 0 console errors, 0 horizontal overflow,
    0 unnamed visible links/buttons, active nav link exposes
    `aria-current="page"`, main landmark is focusable as a skip-link target.
  - Finance month toolbar controls align on one row at 42px height; Reports
    & Analytics From/To/Apply align at 42px height.
  - External source links expose an accessible name
    (`View source (opens in a new tab)`); stale-response guards prevent an
    older API response from overwriting a newer filter selection.
- 2026-12-24 HYDRA-style agricultural-fintech frontend redesign (visual only; all real-data rules unchanged):
  - Self-hosted `Inter` variable and `Poppins` 500–800 `woff2` files in
    `public/assets/fonts/` (served from `'self'`, no CDN or external font).
    Rebuilt token/component/layout/view stylesheets, leaf-sprout logo/favicon,
    forest-green sidebar with bright active pill and illustrated field scene,
    hero banner with flag chip and greeting, pastel KPI cards, dark-green table
    headers, explorer feature card, Farm Summary donut, Quick Actions tiles and
    dark-green mission card (slogan only; no invented quotation text).
  - Desktop 1440x1000 and laptop 1280x760: dashboard uses real `/api/dehat/overview`
    values (0/empty states for an account with no farms), real `/api/finance/overview`
    figures (PKR 667,999 December expense, PKR -667,999 savings, PKR 5,000,000
    overall budget) and real `/api/opportunities` records with source links. No
    fake deltas, placeholder KPI values or trend lines.
  - Dashboard Mandi Rates Overview: crop select populated from `/api/mandi/crops`;
    province select from `/api/geo/provinces`; district select cascades via the geo
    API. Verified in browser: crop "Apple Kala Kullu (Madani)" → 2 rows; Punjab →
    37 districts enabled; Lahore → 1 row; Attock → honest "No mandi prices match
    these filters" empty state; reset → 6 latest rows. Price history asks for the
    same crop + market + unit + quality and draws a line chart only with at least
    two reporting dates; with the current single reporting date (23 Dec 2026) it
    states why no trend is drawn.
  - Browser sweep at 1440x1000, 1280x760, 800x900 and 390x844: 0 console errors,
    0 uncaught page errors, 0 horizontal document overflow on auth, dashboard and
    all nine routes; 0 visible unnamed interactive controls; exactly one active
    nav link with `aria-current="page"` on every route. At 390px the off-canvas
    sidebar opens with `aria-expanded="true"` (nav fits, 0 overflow), the menu
    target is 42x42px, KPI/split/bottom grids collapse to one column, and the
    mandi table scrolls inside its own `.dash-table` container.
  - Sign-in screen checked at desktop and mobile: aside scene, flag chip, copy
    and footnote do not overlap; mobile hides the aside and shows the form card
    full-width with 44px inputs and submit button.
  - Dashboard table source links wrap to two lines with an external-link icon and
    keep the full source name in `title`/`aria-label`; desktop dashboard table
    has 0 internal horizontal overflow.
  - `npm run check`: 73 JavaScript files syntax OK. `npm test`: 34 passed, 0 failed.
- Browser walkthrough of the sign-in screen and all nine routes with **zero console errors** and no error alerts.
- Login through the real form; explorer cascade; calculator arithmetic
  (PKR 1,800,000 capital, PKR 70,000 monthly costs, PKR 50,000 monthly profit,
  36-month payback, 33.3% annual return for the entered assumptions).
- Finance transaction create/delete through the UI.
- Farm create with the async province/district/tehsil selects, then cleanup.
- API smoke tests for payments: outstanding 8,000 and a rejected 409 overpayment.

## Explicit non-claims

- No mandi price or opportunity exists in the delivered database: the
  production data tables are empty by design.
- Automated tests use a separate `hisaabhub_test` database and test-only fixture
  feeds; no fixture content is written to the application database.
- Internet-wide research coverage is never claimed: coverage reflects the
  registered sources and executed queries only.
