# Project Status

**Current phase:** Phase 9 in progress on the laptop: the interface was redesigned at the team's request, and the whole sale is tested from sign-in to completion. Phase 10 has not started. The staging release is outstanding, because the VPS and domain (M9, M10) are not ready.
**Last updated:** 24 December 2026

## How to use this file

Update it at the end of each working session. Status values:

| Status | Meaning |
|---|---|
| Not Started | No code |
| In Progress | Partly written |
| Implemented | Code complete, builds |
| Tested | Automated tests written and passing |
| Verified | Works on the staging site (locally before Phase 3 ends), checked by a person, in three languages where relevant |

Never skip a level. Add evidence for Tested and Verified: a local commit, the command output, or the staging address.

## Phases

| Phase | Status | Evidence |
|---|---|---|
| Planning documents | Written, updated with the team's answers | This directory |
| 0 Foundation | Tested | Commit `4a51c4c`, 23 December 2026: `npm ci`, `npm run verify` (8 unit tests, build) and `npm run test:e2e` (1 test) all exit 0. Not yet tried by a person |
| 1 Design system, shell, languages | Tested | Commit `857cea7`, 23 December 2026: `npm run verify` (49 unit tests, 109 messages in 3 languages, build) and `npx playwright test` (25 tests, axe clean in 3 languages) exit 0. Not yet tried by a person or on an Android phone |
| 2 Database, authentication, RLS | Tested | Commits `bc9b992`, `d032081`, `080a13f`, 23 December 2026: 11 migrations on `harvestlink-dev`, second dry run has nothing pending, 23 tables all with RLS, Security Advisor 0 errors and 1 warning (below). `npm run verify` (109 unit tests, 218 messages in 3 languages, build), `npm run test:db` (61 tests) and `npx playwright test` (43 tests, 9 for accounts) exit 0. Not yet tried by a person |
| 3 Dashboards, user management | Tested | Commits `73fceb8`, `f642d01`, 24 December 2026: `npm run verify` (147 unit tests, 368 messages in 3 languages, build), `npm run test:db` (62 tests), `npx playwright test admin dashboard` (7 tests) and all other browser tests (43) exit 0. One database test failed once when a request lost its connection while the build ran beside it, and passed when run again alone. No migration is pending. Not done: the staging release and its check on a phone, which need M9 and M10. A person signed in as administrator and suspended an account on 24 December 2026; approval and the other screens are not yet tried by a person |
| 4 Harvests and requirements | Tested | Commits `00f2e13`, `6116e77`, `f9451fe`, 24 December 2026: `npm run verify` (187 unit tests, 528 messages in 3 languages, build), `npm run test:db` (62 tests), `npm run seed` twice with the same result, `npx playwright test harvests requirements` (5 tests) exit 0. Of the 50 other browser tests, 49 passed at once; the live approval message of Phase 3 was missed once and then passed three times (known issue below). The account tests ran against the production build, the others against the development server. `npm run verify` failed once because a new form test pressed a button before it was enabled again; the test was corrected. Not yet tried by a person |
| 5 Matching and decisions | Tested | 24 December 2026: `npm run verify` (240 unit tests, 720 messages in 3 languages, build), `npm run test:db` (62 tests), `npx playwright test matching decisions` (4 tests) and the 21 other account tests exit 0. All documented figures match to the paisa. The sample harvest H1 shows Faisalabad, Lahore, Multan, Sahiwal in that order. Not yet tried by a person |
| 6 Storage | Tested | 24 December 2026: `npm run verify` (248 unit tests, 817 messages in 3 languages, build), `npm run test:db` (62 tests), `npx playwright test storage` (2 tests, E5) and `dashboard` (2 tests) exit 0. Nine days for the potatoes of H1 cost Rs 4,500, as documented. Not yet tried by a person |
| 7 Transport and completion | Tested | 24 December 2026: `npm run verify` (274 unit tests, 982 messages in 3 languages, build), `npm run test:db` (62 tests), `npx playwright test transport` (3 tests, E6) and the related `storage`, `dashboard` and `decisions` tests exit 0. Not yet tried by a person |
| 8 3D network | Tested | 24 December 2026: `npm run verify` (295 unit tests, 1,028 messages in 3 languages, build), `npm run test:db` (62 tests), `npx playwright test network` (3 tests, E7) and all 64 other browser tests exit 0. Not yet tried by a person |
| 9 Integration and accessibility | In Progress | 24 December 2026, after the redesign: lint, types, 1,078 messages in 3 languages, 299 unit tests and the build pass. Browser tests of the dashboards, landing page, harvests, requirements, matching, decisions, storage, transport and administration pass. Not run since the redesign: `pages.spec.ts`, `a11y.spec.ts`, `i18n.spec.ts`, two email-link tests of `auth.spec.ts`, and `npm run test:db` (no database change). Outstanding: a person reads the Urdu (M15), a check on a real phone, and the staging check |
| 10 Hardening | Not Started | |
| 11 Production and demonstration | Not Started | |

## Features

| Requirement | Feature | Status | Evidence |
|---|---|---|---|
| FR-01 | Accounts and approval | Tested | US-01 to US-03: `tests/e2e/auth.spec.ts`, `tests/e2e/admin.spec.ts`, `tests/db/permissions.test.ts`. The last step of E1, publishing a requirement, is in `tests/e2e/requirements.spec.ts` |
| FR-02 | Farmers and farms | Tested | US-10: `tests/e2e/harvests.spec.ts`, `features/farmers/schema.test.ts`, `tests/db/permissions.test.ts` (only their agent sees them) |
| FR-03 | Harvest registration | Tested | US-11 to US-13: `tests/e2e/harvests.spec.ts` (a double press leaves one lot), `features/harvests/**/*.test.*`, `tests/db/matches.test.ts` (edit guards), `tests/db/permissions.test.ts` (no buyer can read the minimum price). The two-minute goal on a phone has not been timed with a person |
| FR-04 | Buyer requirements | Tested | US-20: `tests/e2e/requirements.spec.ts`, `features/requirements/schema.test.ts`. US-21 and US-22: `tests/e2e/matching.spec.ts` (nothing private reaches a buyer), `tests/e2e/decisions.spec.ts` (a double press leaves one offer), `features/matching/engine/coverage.test.ts` |
| FR-05 | Matching engine | Tested | `features/matching/engine/*.test.ts` with the documented figures as expected results, `tests/e2e/matching.spec.ts` (order, reasons, calculation, farmer view) |
| FR-06 | Farmer decision | Tested | `tests/e2e/decisions.spec.ts`: no sale without both decisions, both answers look the same, new terms need a new decision, the stored estimate equals the one shown |
| FR-07 | Quantity reservation | Tested | `tests/db/matches.test.ts`, `tests/db/concurrency.test.ts`, and a refused second sale in `tests/e2e/decisions.spec.ts` |
| FR-08 | Storage | Tested | US-40 to US-42: `tests/e2e/storage.spec.ts` (E5: added, requested, approved, a refused smaller capacity, a refused approval without room, released), `features/storage/schema.test.ts`, `features/matching/engine/stores.test.ts`, `tests/db/logistics.test.ts`, two approvals at once in `tests/db/concurrency.test.ts` |
| FR-09 | Transport | Tested | US-50 to US-52: `tests/e2e/transport.spec.ts` (through storage and direct, a split, a declined load, a swap, one load per vehicle and day, a shortfall, a load hidden from other transporters), `features/shipments/plan.test.ts` and `schema.test.ts`, `features/vehicles/schema.test.ts`, `tests/db/logistics.test.ts` |
| FR-10 | Completion with confirmed costs | Tested | US-53, US-54: `tests/e2e/transport.spec.ts` (estimated Rs 463,000 against confirmed Rs 447,350, one rating per side, the buyer never receives the net return), `features/matches/result.test.ts` |
| FR-11 | 3D network | Tested | US-60: `tests/e2e/network.spec.ts` (a moving load that opens its shipment, the same elements in picture and list, filters, no 3D code on other pages or for the list, without WebGL, with reduced motion, phone and Urdu), `features/network/projection.test.ts` and `nodes.test.ts` |
| FR-12 | Three languages and RTL | Tested | `tests/e2e/i18n.spec.ts`, commit `857cea7`. The choice is saved to the profile and used at the next sign-in, and can be changed in the settings |
| FR-13 | Notifications | In Progress | The list, count, live update and marking as read work for approval and suspension (`tests/e2e/admin.spec.ts`). Each later phase adds the texts for its own events |
| FR-14 | Sample and estimate labels | In Progress | Sample tags appear on all sample farmers, harvests and requirements and on no other row, and members of sample organizations see the banner (checked with the sample accounts on 24 December 2026). Every net return carries the Estimate label (Phase 5) |

## Manual tasks

| Task | Status | Owner |
|---|---|---|
| M1 Tools | Done: Node.js 24.12.0, Git 2.52.0 | |
| M2 Project folder and local Git | Done: commit `4e5cb6b`, branch `main`, no remote | |
| M3 Supabase development project | Done: `harvestlink-dev` | |
| M4 `.env.local` | Done, including `DEMO_USER_PASSWORD` and `SEED_CONFIRM` | |
| M5 Authentication settings | Done for development: email confirmation is off. Email templates not verified; they matter with M13 | |
| M6 CLI link | Done | |
| M7 First migration push | Done 23 December 2026, approved by the team after the dry run. M7b, the first administrator, done 24 December 2026 by the team | |
| M8 Seed | Done 24 December 2026 on `harvestlink-dev`, approved by the team. Run twice and reset with the same result; the reset refused a record that joined sample and real data | |
| M9 VPS | Outstanding, skipped in Phase 3 at the team's request | |
| M10 Domain and staging | Outstanding, skipped in Phase 3 at the team's request. The first staging release waits for it | |
| M11 Production database | Not Started | |
| M12 Production release | Not Started | |
| M13 Email sender | Not Started | |
| M14 Backup of the project folder | Phase 4 bundle created; a person must move it off the laptop | |
| M15 Language and price review | First pass needed now: read `/ur` and `/ur-Latn`, including the dashboards, settings, administration, farmer, harvest and requirement pages | |

## Completed

- 23 December 2026: proposal read, versions and official documentation checked, 20 documents written.
- 23 December 2026: planned SQL executed in a throwaway PostgreSQL 16 database. 75 checks and 2 concurrency checks passed. Matching figures calculated with a throwaway prototype. Neither is project code.
- 23 December 2026: the team answered the open questions, and the plan was updated. The Docker, Caddy and release files were tried with a throwaway page (what was and was not tried is in DEPLOYMENT_VPS section 4).
- 23 December 2026: Phase 0. Project generated and pinned to TECH_STACK, security headers, `env.ts`, test tooling, deployment files, `supabase init`. A release build without its values was confirmed to stop, and the standalone server answered with the security headers.
- 23 December 2026: Phase 1. Design tokens, fonts, shared components, landing page, signed-in shell with navigation per role, language switcher, translated not-found and error pages, message checker, and a development-only gallery at `/en/gallery`, confirmed absent from the production build.
- 23 December 2026: Phase 2. Migrations written from the documents and pushed, accounts, sessions, approval page, error mapping, health check and database tests. Two rules were corrected in the documents before the first push: a decision with empty expected terms is refused (`MATCH_CHANGED`), and suspended organizations cannot leave feedback. The production build was started locally: pages, health check and redirects answered, and the secret key is not in the build.
- 24 December 2026: Phase 3. Five dashboards, approval and suspension, activity log, editing of towns, crops and cost assumptions, settings, and live notifications. No answer from Supabase is no longer treated as signed out.
- 24 December 2026: Phase 4. Farmers, farms, harvests and buyer requirements with lists, filters in the address, forms with unit conversion and searchable pickers, and the sample data script. Four planned packages were not needed (TECH_STACK section 6). A form that gets no answer now says so and keeps the input.
- 24 December 2026: Phase 5. Matching engine, ranked buyers with reasons and calculation, farmer view, offers, decisions, new terms, cancelling, and the buyer's view of harvests. Small choices made: the farmer view has its own layout without a menu and opens in the farmer's language; from a list of options it only informs, and the two answers appear for one offer at a time; the server refuses a decision when the estimate changed since it was shown; a buyer without a chosen requirement sees distances from its own town. The unit test for an unknown notification code now uses an invented code, because `match.confirmed` has a text.
- 24 December 2026: Phase 6. Facilities with their space, storage found for a sale or a harvest, requests, approval and release. Small choices made: capacity is entered in tonnes and the charge per maund and day; a storage cost in a list is quantity × charge × days and is marked as an estimate; crops of a facility are added before old ones are removed, so it never has none. Corrected on the way: the activity log had a text for `storage.approved`, but the database writes `storage.accepted`.
- 24 December 2026: Phase 7. Vehicles, loads, the steps of a trip, completion with confirmed costs, and ratings. Small choices made: a load is planned from a sale or a booking, and the page offers only the roads that are still needed; vehicles that are too small are listed without a button; a cost must be entered even when it was 0; the history names people of the reader's own organization and otherwise the side ("the transporter"), because names of other organizations are not readable; the dashboard compares estimated and confirmed totals only over sales that have both.
- 24 December 2026: Phase 8. The supply network in 3D and as a list, from what the reader can already see. Small choices made: towns that are close together are moved apart a little, and the page says that positions are approximate; the wheel scrolls the page, and buttons zoom; the panel stands below the picture except on very wide screens; storage opens the storage page for agents, because there is no page for a single store of someone else; vehicles have no link for agents, and nothing has one for administrators. The sample data has no sale or shipment, so routes appear only after a sale is made.
- 24 December 2026: "Delivery failed". Migrations 12 and 13 were pushed to harvestlink-dev after the team saw the dry run. Decided by the team: a reason is required, the buyer's quantity opens again, the lost crop does not go back on sale. Also agreed: crop lost before the store or between the store and the buyer counts too, and the whole sold quantity stays off sale, even a part that was never sent. "Cancel the sale" is not shown any more once goods have left, because the database refuses it. Evidence: `npm run verify` (297 unit tests, 1,041 messages in 3 languages, build), `npm run test:db` (64 tests), `npx playwright test transport decisions` (6 tests).
- 24 December 2026: Phase 9, first part. New design of every screen (palette, grouped menu, landing and sign-in, forms in sections, step indicator for sales and loads, lists as cards on phones). Dashboards show open requirements, free storage, vehicles, the best buyer for the latest harvests from the same engine, latest records and recent activity. No new package and no change to the database: charts are plain HTML bars, because Recharts would add weight for two bars. A harvest that is sold out says "Sold", and a harvest and a requirement list their own offers and sales. New tests: `journey.spec.ts` (a whole sale by links only) and `pages.spec.ts` (every page of every role).

### Left for later phases

- First staging release (expected output of Phase 3): after M9 and M10.
- Before the demonstration: a harvest registered live is not a sample. Once it has an offer to a sample buyer, `npm run seed -- --reset-sample` stops and names the offer, as SAMPLE_DATA_AND_DEMO requires. Decide in Phase 9 or 11 how to clear it.
- Dashboard quantities are added up over at most 1,000 rows. Move the sum into the database before an organization has more.
- Changes to towns, crops and cost assumptions are not in the activity log. The log is written only by database functions, there is none for these tables, and Phase 3 adds nothing to the database.
- Every phase that sends a new notification code: add its text under `notifications.items`. Until then a general text is shown.
- Next migration: `revoke execute on function public.rls_auto_enable() from authenticated`, only if the function exists. Supabase creates it as a safety trigger, and our grant on all functions includes it. PostgreSQL refuses direct calls to trigger functions, so it is a warning and not a hole.
- Every phase that adds a page: remove `planned` from its item in `components/shell/navigation.ts`.
- Addresses with a file extension, such as `/missing.txt`, show the plain Next.js 404 page. A translated `global-not-found` cannot be reached, because `[locale]` matches every address first.

- The build reads towns and crops from Supabase, so it needs a network connection and an active project.
- The Docker image has not been built from this project, because Docker Desktop was not running. Build it before the first staging release.

## Questions answered by the team

| # | Question | Answer, 23 December 2026 |
|---|---|---|
| Q1 | How much time and how many developers? | Ignore the time limit and build the full scope. Claude Code builds it on one laptop |
| Q2 | Urdu wording and font? | Proper everyday Urdu, in the font style normally used |
| Q3 | Are the commission, handling, freight, loss and price figures acceptable? | Yes, as the team's assumptions. They are still not verified market data and stay labelled as estimates and samples |
| Q4 | Who can start a proposal? | Buyers and agents |
| Q5 | Hosting? | A VPS. We assume Supabase itself stays hosted |

## Open questions

| # | Question | Default in use | Needed by |
|---|---|---|---|
| Q6 | Which VPS provider and domain? | None chosen; requirements in DEPLOYMENT_VPS section 2 | Before the first staging release |

## Known issues and risks

| Risk | Effect | Response |
|---|---|---|
| The laptop holds the only copy of the code | Everything lost if it fails | M14 after every phase |
| VPS too small to build | Failed releases | Swap in M9, 4 GB memory or more |
| Domain or DNS not ready | No HTTPS, no staging | Buy the domain early, M10 |
| The live message "Your account is approved." was sometimes missed | Solved in Phase 5. A probe showed that Supabase reports `SUBSCRIBED` up to about 3 seconds before it follows the database, and rows added in between are lost (3 of 6). The list is now refreshed on the later `system` message | The browser test passed 7 of 7 times since. API_AND_SERVER_ACTIONS section 8 |
| The documented revenue of H5 and H7 falls on an exact half paisa and is one paisa lower than the document's own "half up" rule gives | None for users: one paisa | The engine keeps the published figures, as the team decided on 24 December 2026 (BUSINESS_LOGIC_AND_MATCHING section 7) |
| Browser tests are slow when the laptop is short of memory | Timeouts that look like bugs | Close other programs. `npm run build`, then `npx next start`, avoids the compile waits, except for the gallery tests. Account tests run one at a time on purpose |
| Unit tests time out when the laptop is short of memory | Two time-limited tests failed once while Windows moved 10,000 pages a second to the disk. The code was as fast as before (78 ms against 75 ms for 500 buyers) | Vitest uses four workers instead of twelve. Close other programs before a verification |
| Browser tests run out of time when the laptop is short of memory | In Phase 7 two tests ended at their time limit with 84 MB free and 23,000 pages a second swapped. Every step in their recordings had succeeded | Run them with `--workers=1`, and close other programs first. No limit was raised. If a run is cut off, its `e2e-…` accounts stay in harvestlink-dev and show up in lists. One such run left four, which were removed on 24 December with the same steps as the tests' own clean-up |
| A sale of which nothing arrived could not be closed | Solved on 24 December 2026. The agent closes it as "Delivery failed" with a reason (`fail_delivery`, migrations 12 and 13) | Tested in `tests/db/matches.test.ts` and `tests/e2e/transport.spec.ts` |
| A database test answers with an empty error code | A lost connection looks like a missing permission | Run `npm run test:db` again alone, not beside a build |
| Cache Components are new to most developers | Build errors | ADR-06 rules and its escape hatch |
| next-intl, session refresh and Cache Components share `proxy.ts` | Lost cookies or redirects | Tested together in Phase 2, except the refresh of an expired token, which needs an hour-old session |
| Free Supabase project pauses when unused | Site down on the day | Open it the day before |
| ESLint 9 is marked as no longer supported by its authors | No fixes for the linter | Keep the pin until `eslint-plugin-react` supports ESLint 10 (TECH_STACK section 4) |
| Urdu not yet read by a person on the team | Loss of trust | M15 |

## Blockers

- M9 and M10 block the first staging release, and with it the check on a phone. They do not block Phase 9.

## Decision log

| Date | Decision | Document |
|---|---|---|
| 23 Dec 2026 | ADR-01 to ADR-12 | SYSTEM_ARCHITECTURE |
| 23 Dec 2026 | Rank by total estimated net return | BUSINESS_LOGIC_AND_MATCHING |
| 23 Dec 2026 | TypeScript 6.0.3 and ESLint 9 pinned | TECH_STACK |
| 23 Dec 2026 | Full scope, no time-based cuts (team) | DEVELOPMENT_PHASES |
| 23 Dec 2026 | VPS instead of Vercel (team) | DEPLOYMENT_VPS |
| 23 Dec 2026 | Local folder and local Git, no GitHub repository (team) | MANUAL_SETUP_GUIDE M2 |
| 23 Dec 2026 | Nastaliq across the Urdu interface (team asked for the commonly used style) | UI_UX_DESIGN_SYSTEM |
| 23 Dec 2026 | Cost, price and loss assumptions accepted; buyers and agents can both propose (team) | BUSINESS_LOGIC_AND_MATCHING |
| 24 Dec 2026 | A sale of which nothing arrived ends as "Delivery failed"; the lost crop stays off sale (team) | BUSINESS_LOGIC_AND_MATCHING section 15 |
| 24 Dec 2026 | The published figures of H5 and H7 stay as they are (team) | BUSINESS_LOGIC_AND_MATCHING section 7 |
