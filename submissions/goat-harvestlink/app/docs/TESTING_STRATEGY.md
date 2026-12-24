# Testing Strategy

## 1. Principles

1. A feature is complete only when its logic, database effect, validation, permissions and tests work. A page that renders is not a feature.
2. Test rules where they live: calculations in unit tests, permissions and transactions against a real database, journeys in a browser.
3. The matching engine and the database functions get the most tests, because mistakes there cost a farmer money.
4. Tests check outcomes, not implementation details.

## 2. Layers

| Layer | Tool | Location | Needs | When |
|---|---|---|---|---|
| Unit | Vitest | `*.test.ts` beside the code | Nothing | Every change |
| Component | Vitest, Testing Library, jsdom | `*.test.tsx` | Nothing | Every change |
| Database | Vitest with supabase-js as real users | `tests/db/` | A test database | Schema or function changes, before merge |
| End to end | Playwright | `tests/e2e/` | Running application and seeded data | Before finishing a phase |
| Accessibility | axe with Playwright | `tests/e2e/a11y.spec.ts` | Same | Phases 1 and 9 onward |

**Which database?** Preferred: local Supabase (`npx supabase start`), which needs Docker with at least 7 GB of memory. If a laptop cannot run it, use the hosted **development** project, never the demonstration one. Database tests create organizations with a random prefix and clean up after themselves.

They need `SUPABASE_SECRET_KEY` in `.env.local` to approve and remove test organizations, and the linked CLI (M6) for the check that every table has RLS. Users sign in once per run, because Supabase limits sign-ins per address. The account tests in `tests/e2e/auth.spec.ts` use the same key.

Async Server Components are not rendered in jsdom. Test their child components with plain data and cover the page in Playwright.

## 3. Commands

| Script | Runs |
|---|---|
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` then `tsc --noEmit` |
| `npm run check:messages` | Translation completeness |
| `npm test` | Unit and component tests |
| `npm run test:db` | Database tests, one file at a time |
| `npm run test:e2e` | Playwright |
| `npm run verify` | lint, typecheck, check:messages (added in Phase 1 with its script), test, build |

After a failure, re-run only the failing test while fixing it, then the full layer once.

## 4. Test cases by requirement

| # | Area | Layer | Key cases |
|---|---|---|---|
| 1 | Authentication | e2e, db | Sign up per role; pending state; sign in and out; wrong password message; signed-out visitor redirected and returned to the same page; external `next` rejected; metadata role `admin` rejected |
| 2 | Role permissions | db | Section 5 |
| 3 | Harvest registration | unit, db, e2e | Unit conversion; two inserts are atomic; edit guards; same id twice gives one lot |
| 4 | Buyer requirements | db, e2e | Create, pause, close; date rules; protected columns; locked while proposals are open |
| 5 | Matching | unit | Section 6 |
| 6 | Quantity and quality | unit, db | A satisfies B; C rejected for B; quantity above availability refused; minimum lot |
| 7 | Net return | unit | Golden values below |
| 8 | Storage | db, e2e | Over-request, two approvals at once, release returns space, cannot shrink below reserved |
| 9 | Vehicle capacity | db | Overweight refused, exact capacity accepted, double booking refused |
| 10 | Shipment status | db, e2e | Allowed steps only; history rows; partial delivery; cancel rules |
| 11 | Urdu RTL | e2e, component | `dir="rtl"` and `lang="ur"`; navigation on the right; no page scroll sideways at 360 px; no English left on P0 pages |
| 12 | Roman Urdu | e2e, unit | Switch keeps the page and filters; `dir="ltr"`; preference saved |
| 13 | Validation | component, unit | Every schema: valid, each invalid field, focus on first error |
| 14 | Unauthorized access | db, e2e | Direct Data API calls; URL of another organization's record gives not found |
| 15 | Responsive | e2e | 360×740, 768×1024, 1440×900 for each P0 page |

## 5. Permission tests

Sign in as each role and call the Data API directly, without the application. For each table in the permission matrix, check one allowed and one denied operation. Minimum denied cases:

- Buyer reads `harvest_lot_private` and `match_private`: zero rows.
- Rival buyer reads another's requirement or match: zero rows.
- Another agent reads farmers: zero rows.
- Admin reads farmers: zero rows.
- Any user updates `profiles.role`, `organizations.status`, `quantity_committed_kg`, `is_sample`: permission denied.
- Buyer calls `record_farmer_decision`: `FORBIDDEN`.
- Pending or suspended organization writes: refused.
- Signed-out client reads anything except towns and crops: permission denied.
- Direct call to `private.*`: refused.

A generic test also lists all tables in `public` and fails if one has RLS disabled.

## 6. Matching engine tests

**Golden values:** every row of SAMPLE_DATA_AND_DEMO section 6, to the paisa, plus the full breakdown of the four potato options.

| Group | Cases |
|---|---|
| Eligibility | Each rejection code once; first failing rule wins; deadline today is accepted; harvest date after the deadline is rejected |
| Distance | Same town gives 10 km; symmetrical; known pairs |
| Transport | Exact capacity is one trip; one kg more is two trips; vehicle at origin has no reposition cost; no vehicles gives the standard rate; pickup costs nothing |
| Storage | Wait equal to the limit needs none; one more day does; cheapest facility chosen by total and not by rate; full facilities give `NO_STORAGE` |
| Loss | Cap applies; storage rate used after storage |
| Ranking | Higher price with lower net ranks lower; near-tie broken by fit; stable order with identical values; negative net separated |
| Farmer's minimum | Caution shown, not hidden |
| Split | Never exceeds the lot or a buyer; stops when nothing profitable is left; respects minimum lots |
| Reasons | At most four, cautions first, parameters present for every translation |
| Properties | More price never lowers net; more distance never raises it; output never contains `NaN` |
| Speed | 500 requirements under 200 ms |

## 7. Database function tests

Each function: success, wrong role, wrong organization, wrong state, each business error, and an audit or event row. Concurrency tests use two clients with `Promise.all`:

1. Two confirmations on one lot where only one fits: exactly one succeeds, committed equals its quantity.
2. Two storage approvals for the last space: exactly one succeeds.
3. Two assignments of one vehicle on one day: exactly one succeeds.
4. The same `create_match` twice: one row.

The planning prototype already checked these rules in a scratch database (cases 1 and 2 with real parallel sessions). Rewrite them as project tests in Phase 2 onward. Do not assume they carry over.

## 8. End-to-end journeys

| ID | Journey | Phase |
|---|---|---|
| E1 | Sign up as a buyer, admin approves, publish a requirement | 3, 4 |
| E2 | Register farmer and harvest, see ranked matches | 5 |
| E3 | Full sale: propose, farmer accepts, buyer accepts, quantity drops | 5 |
| E4 | Second sale of the same produce is refused with a clear message | 5 |
| E5 | Storage request, approval, capacity change | 6 |
| E6 | Shipment from pending to delivered, sale completed, confirmed figures shown | 7 |
| E7 | Network page: list view shows the shipment, 3D canvas appears without console errors | 8 |
| E8 | E2 in Urdu on a phone viewport | 9 |

Selectors use roles and labels in English, and `data-testid` only for journeys that run in several languages. Playwright signs in once per role and reuses the stored session.

## 9. Coverage priorities

| Code | Target |
|---|---|
| `features/matching/engine`, `lib/units`, `lib/money` | 95% branches |
| Zod schemas, error mapping | 90% |
| Database functions | Every error code raised at least once |
| Components | Behaviour that can break, no numeric target |

## 10. When checks run

There is no online repository, so the laptop is the gate. Run `npm run verify` before each commit, the database tests after schema or function changes, and the end-to-end tests before finishing a phase. `npm run release` packs committed work only, and a build failure or an unhealthy container leaves the running site as it was.

## 11. Acceptance gate

A story is **Verified** when its acceptance criteria are demonstrated on the staging site, automated tests pass, it works in all three languages at 360 px, and PROJECT_STATUS is updated with the evidence.
