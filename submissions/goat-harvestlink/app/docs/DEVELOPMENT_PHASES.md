# Development Phases

The master roadmap. Execute one phase at a time, on request. Do not start a later phase early.

## Rules for every phase

**Definition of done, in addition to each phase's own list:**
1. `npm run verify` passes, and the work is committed to local Git.
2. New behaviour has the tests named in the phase, and they pass.
3. Every new screen has loading, empty, error and success states, works at 360 px, and is complete in all three languages.
4. Nothing on screen is fake. Unfinished items are absent or labelled "Planned".
5. PROJECT_STATUS.md is updated with evidence. Documents affected by a changed decision are updated.
6. A person has tried it.

Generated code is not a finished phase. **Implemented, built, tested, verified**, in that order.

## Overview

| Phase | Result | Depends on | Manual tasks |
|---|---|---|---|
| 0 | Project folder, tooling, deployment files | – | M1, M2, M14 |
| 1 | Design system, shell, three languages | 0 | M15 (first pass) |
| 2 | Database, security, authentication | 0 (1 for screens) | M3 to M7 |
| 3 | Dashboards, settings, administration | 1, 2 | M9, M10 |
| 4 | Harvests and requirements | 3 | M8 |
| 5 | Matching and decisions | 4 | – |
| 6 | Storage | 5 | – |
| 7 | Transport, completion, feedback | 5 (6 for storage legs) | – |
| 8 | 3D network | 4 for data, 7 for routes | – |
| 9 | Integration, responsiveness, accessibility | 4 to 8 | M15 (final) |
| 10 | Hardening | 9 | – |
| 11 | Production and rehearsal | 10 | M11, M12, M13 |

### Scope and order

**The full scope is built.** Every P0 and P1 item in PRODUCT_REQUIREMENTS section 3 belongs to a phase below. Nothing is cut to save time, and a phase is finished only when it meets its "Done when" list. P2 items come after Phase 11, each with its own short design.

Run the phases in number order, one Claude Code session per phase, in the project folder on the laptop. Two sessions must not edit the folder at the same time. The "Verify" lines join commands with `&&`, which works in Git Bash and PowerShell 7; in Windows PowerShell 5 run them one by one. If a session ends in the middle of a phase, commit what works, record the rest in PROJECT_STATUS, and continue the same phase next time.

---

## Phase 0: Foundation

- **Objective:** a clean project folder where every check runs.
- **Features:** none visible.
- **Dependencies:** M1, M2. The folder contains `docs/` and nothing else.
- **Files:** Next.js project with `src/`, exact versions from TECH_STACK, `next.config.ts` (security headers, `standalone` output, `deploymentId`), the deployment files in DEPLOYMENT_VPS section 4, `.env.example`, `.nvmrc`, Prettier and ESLint configuration, Vitest and Playwright configuration, `src/lib/env.ts`, root `README.md` pointing to `docs/`, root `AGENTS.md` importing `docs/AI_DEVELOPMENT_INSTRUCTIONS.md` outside the block managed by Next.js, and `CLAUDE.md` pointing to it.
- **Database, backend:** none. Run `npx supabase init`.
- **Frontend:** the default page replaced by a minimal title.
- **UI/UX:** none.
- **Security:** `.env*` ignored except the example. `env.ts` refuses to expose non-public values.
- **Tests:** one unit test for `env.ts`, one Playwright test that opens the page.
- **Manual tasks:** M1, M2, M14.
- **Done when:** `npm ci` installs cleanly and everything passes; TypeScript is 6.0.3 with `strict` and `noUncheckedIndexedAccess`; `git status` never lists `.env.local`; the first commit exists.
- **Verify:** `npm ci && npm run verify && npm run test:e2e`
- **Expected output:** all commands exit 0, and the page opens at `localhost:3000`.

## Phase 1: Design system, shell, localization

- **Objective:** the look, the layout and the language system that every later screen uses.
- **Features:** FR-12, US-70. Landing page, public and signed-in shells, language switcher.
- **Dependencies:** 0.
- **Files:** `src/i18n/*`, `src/proxy.ts` (locale only), `messages/*`, `app/[locale]/layout.tsx`, route group layouts, `components/ui/*`, `components/shared/*` (StatusBadge, Money, Quantity, EstimateLabel, SampleTag, EmptyState, PageHeader), `lib/units.ts`, `lib/money.ts`, `lib/dates.ts`, `scripts/check-messages.ts`.
- **Database, backend:** none.
- **Frontend:** tokens and fonts from the design system, with Nastaliq across the whole Urdu interface, navigation per role driven by a typed configuration, error and not-found pages. A development-only component gallery that is excluded from production.
- **UI/UX:** all state components, focus styles, reduced motion.
- **Security:** none new.
- **Tests:** units and money (including paisa round trips for maund and tonne), message completeness, StatusBadge, language switch keeps the page, RTL direction, no clipped Urdu text in the gallery at 360 px, axe on the landing page and gallery.
- **Manual tasks:** M15 first pass on the glossary.
- **Done when:** `/en`, `/ur`, `/ur-Latn` render with correct `lang` and `dir`; no literal text in components; components pass in RTL; `components.json` shows Radix and RTL.
- **Verify:** `npm run verify && npx playwright test i18n a11y`
- **Expected output:** a polished landing page and empty shell in three languages.

## Phase 2: Database, authentication, RLS

- **Objective:** the secure data foundation, before any feature depends on it.
- **Features:** FR-01.
- **Dependencies:** 0, and 1 for the screens.
- **Files:** migrations 1 to 11 from DATABASE_SCHEMA section 6, `lib/supabase/*`, `lib/auth/session.ts`, `lib/errors.ts`, session refresh in `proxy.ts`, `(auth)` pages, `auth/confirm/route.ts`, `api/health/route.ts`, `tests/db/*`.
- **Database:** everything. Copy the SQL blocks from the documents exactly. Correct a document first if a change is needed.
- **Backend:** authentication actions, `requireRole`, error mapping, cached reference data.
- **Frontend:** sign up, sign in, forgot and update password, pending approval page.
- **UI/UX:** role choice with icon and one-line explanation. Password recovery is marked unavailable until M13.
- **Security:** complete RLS, grants, function permissions.
- **Tests:** permission tests, every function error, the four concurrency tests, E1 first half.
- **Manual tasks:** M3, M4, M5, M6, M7.
- **Done when:** 23 tables exist with RLS; all denied cases in TESTING_STRATEGY section 5 pass; Security Advisor has no errors; a new account lands on the pending page.
- **Verify:** `npx supabase db push --remote --dry-run` (nothing pending), `npm run verify`, `npm run test:db`, `npx playwright test auth`
- **Expected output:** working accounts on a database that refuses everything it should.

## Phase 3: Dashboards and user management

- **Objective:** each role has a home, and administrators can approve organizations.
- **Features:** FR-13, US-01 to US-03, profile, organization and language settings, notification list, editing of towns, crops and assumptions.
- **Dependencies:** 1, 2.
- **Files:** `features/dashboard`, `features/admin`, `features/settings`, `features/notifications`.
- **Database:** none new.
- **Backend:** `setOrganizationStatus`, `saveTown`, `saveCrop`, `saveAssumptions`, profile and organization updates, `markNotificationsRead`.
- **Frontend:** role dashboards with honest empty states, admin queue, reference-data screens, audit log screen, settings, notification menu with realtime.
- **UI/UX:** "waiting for you" comes first.
- **Security:** protected layouts call `requireRole`; an administrator is created with the SQL in MANUAL_SETUP_GUIDE M7b until the seed exists.
- **Tests:** E1 complete, wrong role gets not found, approval takes effect at once, only administrators read the audit log.
- **Manual tasks:** M9, M10.
- **Done when:** a pending organization unlocks after approval without signing in again; five roles see five different homes.
- **Verify:** `npm run verify && npm run test:db && npx playwright test admin dashboard`
- **Expected output:** the first staging release on the VPS, checked on a phone.

## Phase 4: Harvests and requirements

- **Objective:** real supply and demand data.
- **Features:** FR-02, FR-03, FR-04, FR-14. US-10 to US-13, US-20.
- **Dependencies:** 3.
- **Files:** `features/farmers`, `features/harvests`, `features/requirements`, `components/shared/DataTable`, `scripts/seed.ts`.
- **Database:** none new.
- **Backend:** actions and schemas for farmers, farms, harvests and requirements. Filtered, sorted, paginated queries. Duplicating a requirement opens the form with its values.
- **Frontend:** lists (table on desktop, cards on phones), detail pages, forms with unit conversion, town and farmer pickers.
- **UI/UX:** harvest registration in under two minutes on a phone. Adding a farmer happens inside the harvest form without losing input.
- **Security:** minimum price is visibly marked private, and a test proves buyers cannot read it.
- **Tests:** schemas, forms, edit guards, duplicate submission, filters in the URL, seed and `--reset-sample` are repeatable.
- **Manual tasks:** M8.
- **Done when:** an agent registers and edits, a buyer publishes and pauses, and sample tags appear only on seeded rows.
- **Verify:** `npm run verify && npm run test:db && npm run seed && npm run seed && npx playwright test harvests requirements`
- **Expected output:** populated lists for agent and buyer.

## Phase 5: Matching and decisions

- **Objective:** the heart of the product.
- **Features:** FR-05, FR-06, FR-07. US-21, US-22, US-30 to US-36.
- **Dependencies:** 4.
- **Files:** first `features/matching/engine/*` with tests, then `features/matching/queries.ts`, `features/matches/*`, match list, match detail, farmer view.
- **Database:** none new.
- **Backend:** propose, farmer decision with the server-side estimate, buyer decision, counter, cancel.
- **Frontend:** ranked list, cost bar and table, reasons, split plan, farmer view, negotiation history, buyer's view of harvests.
- **UI/UX:** design system 7.1 and 7.2. Equal accept and decline buttons.
- **Security:** buyer pages never query private tables. The browser cannot supply an estimate.
- **Tests:** all of TESTING_STRATEGY section 6, function tests, E2, E3, E4.
- **Manual tasks:** none.
- **Done when:** golden values match to the paisa; a sale confirms only with both decisions; the second sale is refused; the stored estimate equals what was shown.
- **Verify:** `npm run verify && npm run test:db && npx playwright test matching decisions`
- **Expected output:** H1 potato shows Faisalabad, Lahore, Multan, Sahiwal in that order.

## Phase 6: Storage

- **Objective:** list, find and reserve space safely.
- **Features:** FR-08. US-40 to US-42.
- **Dependencies:** 5.
- **Files:** `features/storage`.
- **Database:** none new.
- **Backend:** save facility and crops, request, respond, release.
- **Frontend:** facility list and form, suitable facilities for a sale with estimated cost, request queue, capacity bar with its allocation history.
- **UI/UX:** capacity shown as used elsewhere, reserved and free, with text values.
- **Security:** only the owner approves.
- **Tests:** E5, functions, two approvals at once, capacity edits.
- **Manual tasks:** none.
- **Done when:** capacity drops on approval and returns on release, and can never go below zero.
- **Verify:** `npm run verify && npm run test:db && npx playwright test storage`
- **Expected output:** nine days of cold storage booked for H1.

## Phase 7: Transport and completion

- **Objective:** move goods, track them and close the sale.
- **Features:** FR-09, FR-10. US-50 to US-54.
- **Dependencies:** 5, and 6 for storage legs.
- **Files:** `features/vehicles`, `features/shipments`, completion form in `features/matches`.
- **Database:** none new.
- **Backend:** vehicles, shipment creation, assignment and vehicle swap, status changes with partial delivery, completion, `saveFeedback`.
- **Frontend:** vehicle list and form, shipment planning (suggests a split when the load is too large), timeline, carrier's phone view, estimated against confirmed comparison, rating after completion.
- **UI/UX:** one large next-step button for the transporter.
- **Security:** a carrier sees only its current shipments.
- **Tests:** E6, transitions, capacity, double booking, shortfall, one rating per party and only after completion.
- **Manual tasks:** none.
- **Done when:** a sale goes from confirmed to completed through both kinds of route, and confirmed net return appears.
- **Verify:** `npm run verify && npm run test:db && npx playwright test transport`
- **Expected output:** a complete history from harvest to confirmed return.

## Phase 8: 3D network

- **Objective:** show the whole chain in one meaningful picture.
- **Features:** FR-11. US-60.
- **Dependencies:** 1 for the scene with fixtures, 4 for real nodes, 7 for routes.
- **Files:** `features/network` (`projection.ts`, `queries.ts`, `NetworkScene.tsx`, `NetworkList.tsx`, `NetworkPanel.tsx`).
- **Database:** none.
- **Backend:** `getNetwork`, capped and using the user's own access.
- **Frontend:** scene, filters, side panel, list tab.
- **UI/UX:** SYSTEM_ARCHITECTURE section 6. Phones start on the list.
- **Security:** no names of farmers in node data.
- **Tests:** projection and node building in unit tests, E7, list and scene show the same counts, component is not loaded on other pages.
- **Manual tasks:** none.
- **Done when:** selecting a route opens its shipment; an in-transit shipment moves; the page works without WebGL and with reduced motion.
- **Verify:** `npm run verify && npx playwright test network`
- **Expected output:** the H1 route Okara store to Faisalabad visible and selectable.

## Phase 9: Integration and refinement

- **Objective:** make it one product.
- **Features:** links between all six features, consistent notifications, complete translations.
- **Dependencies:** 4 to 8.
- **Files:** changes across features, no new domains.
- **Database, backend:** indexes or queries only if measurements justify them.
- **Frontend:** every P0 screen at three widths and in three languages.
- **UI/UX:** run the review checklist on every screen. Remove anything that does nothing.
- **Security:** none new.
- **Tests:** E8, axe on all P0 pages in English and Urdu, keyboard and screen reader passes.
- **Manual tasks:** M15 final review.
- **Done when:** the demonstration journey runs without touching the address bar; there are no serious axe violations; an Urdu reviewer has signed off.
- **Verify:** `npm run verify && npm run test:e2e`
- **Expected output:** a recorded full journey in English and in Urdu.

## Phase 10: Hardening

- **Objective:** find problems before users and judges do.
- **Features:** none.
- **Dependencies:** 9.
- **Files:** fixes and tests.
- **Database:** corrective migrations only.
- **Backend, frontend:** error paths, slow network, expired session, double clicks.
- **UI/UX:** error messages read by someone outside the team.
- **Security:** complete the checklist in DATABASE_RLS_SECURITY section 7, `npm audit`, Security and Performance Advisors, search the built files for `sb_secret`.
- **Tests:** full suite, performance against NFR-02, NFR-03 and NFR-07.
- **Manual tasks:** none.
- **Done when:** no open high-severity issue, targets met or the gap recorded, and known issues listed.
- **Verify:** `npm run verify && npm run test:db && npm run test:e2e && npm audit --omit=dev`
- **Expected output:** a short findings list in PROJECT_STATUS with each item fixed or accepted.

## Phase 11: Production and demonstration

- **Objective:** a reliable public URL and a rehearsed story.
- **Features:** none.
- **Dependencies:** 10.
- **Files:** documentation.
- **Database:** migrations applied to production.
- **Backend, frontend:** frozen except for agreed fixes.
- **UI/UX:** presentation laptop and phone checked at their real resolution.
- **Security:** production checklist in DEPLOYMENT_VPS section 7.
- **Tests:** smoke test on the production URL.
- **Manual tasks:** M11, M12, M13.
- **Done when:** the smoke test passes on mobile data; the journey was rehearsed three times within time; a backup video exists.
- **Verify:** open `/api/health`, then smoke test steps 1 to 6.
- **Expected output:** the public URL, backup video and presenter notes.
