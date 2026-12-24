# System Architecture

## 1. High-level view

```mermaid
flowchart LR
  subgraph Client["Browser"]
    UI["React UI<br/>Server + Client Components"]
    TD["3D network<br/>React Three Fiber, lazy"]
  end
  subgraph VPS["VPS (Docker, behind Caddy)"]
    PX["proxy.ts<br/>locale + session refresh"]
    RSC["Server Components<br/>reads"]
    SA["Server Actions<br/>validate + write"]
    ME["Matching engine<br/>pure TypeScript"]
    RH["Route Handlers<br/>auth confirm, health"]
  end
  subgraph Supabase["Supabase (ap-south-1)"]
    AUTH["Auth"]
    API["Data API"]
    DB[("PostgreSQL<br/>RLS + functions")]
    RT["Realtime<br/>notifications only"]
  end
  UI --> PX --> RSC
  UI --> SA
  RSC --> ME
  RSC --> API
  SA --> API
  RH --> AUTH
  PX --> AUTH
  API --> DB
  DB --> RT --> UI
  TD --- UI
```

There is one deployable application and one database. No microservices, queues or separate API server: nothing here needs them, and each would be one more thing to run on the VPS.

## 2. System boundaries

| Concern | Owner | Not allowed |
|---|---|---|
| Rendering, forms, navigation | Next.js | Deciding whether a write is permitted |
| Input shape and friendly messages | Zod in Server Actions | Being the only validation |
| Who can see or change a row | PostgreSQL RLS and grants | Being skipped with a secret key |
| Quantities, capacity, state changes | PostgreSQL functions | Being recalculated in the browser |
| Net return, ranking, reasons | TypeScript engine on the server | Reading the database itself |
| Text | next-intl message files | Being stored in the database or returned by actions |

## 3. Request flows

### 3.1 Reading a page

1. `proxy.ts` resolves the locale and refreshes the Supabase session cookie.
2. The page renders a static shell immediately. Data components sit inside `<Suspense>` with a skeleton.
3. A query function in `features/*/queries.ts` creates the server Supabase client and selects rows. RLS filters them.
4. The component renders. Nothing user-specific is cached on the server.

### 3.2 Simple edit (add a farmer)

`Form → Server Action → requireRole → Zod → insert under RLS → revalidatePath → result object → toast`

### 3.3 State change (farmer accepts)

`Form → Server Action → requireRole → Zod → recompute estimate on the server → rpc('record_farmer_decision') → PostgreSQL locks match, lot, requirement → checks → commit or raise a code → translated message`

### 3.4 Matching

```mermaid
sequenceDiagram
  participant A as Agent
  participant P as Matches page (server)
  participant D as Database
  participant E as Engine
  A->>P: Open harvest matches
  P->>D: Lot, open requirements, vehicles, facilities, assumptions (RLS)
  D-->>P: Rows
  P->>E: rankMatches(input)
  E-->>P: Ranked options with reasons
  P-->>A: Cards with breakdowns
  A->>P: Propose to buyer
  P->>D: create_match()
```

Suggestions are computed on demand and never stored, so they cannot go stale. A `matches` row exists only once someone proposes.

## 4. Low-level structure

```text
harvestlink/
├── docs/                          This documentation
├── messages/                      en.json, ur.json, ur-Latn.json
├── public/
├── Dockerfile
├── deploy/                        compose.yaml, deploy.sh, caddy/, .env.example
├── scripts/
│   ├── seed.ts                    Loads the sample users and data, uses the secret key locally
│   ├── sample-data.ts             The sample records themselves
│   ├── check-messages.ts          Fails when a language is missing a key
│   └── release.mjs                Sends a commit to the VPS
├── supabase/
│   ├── config.jsonc               Created by "supabase init"
│   └── migrations/                Ordered SQL files
├── src/
│   ├── proxy.ts                   Locale and session
│   ├── i18n/                      routing.ts, request.ts, navigation.ts
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx         Root layout: lang, dir, fonts, providers
│   │   │   ├── (public)/          Landing page
│   │   │   ├── (auth)/            sign-in, sign-up, forgot-password, update-password, link-expired
│   │   │   ├── (farmer)/          Farmer view without navigation: harvests/[id]/matches/farmer, matches/[id]/farmer
│   │   │   └── (app)/             Signed-in area with navigation shell
│   │   │       ├── dashboard/
│   │   │       ├── farmers/
│   │   │       ├── harvests/      list, new, [id], [id]/edit, [id]/matches
│   │   │       ├── requirements/  list, new, [id], [id]/edit
│   │   │       ├── matches/       list, [id]
│   │   │       ├── storage/       own or suitable storage, facilities/, requests, allocations
│   │   │       ├── vehicles/
│   │   │       ├── shipments/     list, new, [id]
│   │   │       ├── network/       3D view and list
│   │   │       ├── settings/
│   │   │       └── admin/         organizations, reference-data, audit-log
│   │   ├── auth/confirm/route.ts  Email link exchange, no locale
│   │   └── api/health/route.ts
│   ├── features/                  One folder per domain
│   │   └── harvests/              queries.ts, actions.ts, schema.ts, components/
│   ├── features/matching/engine/  Pure functions, no imports from Next or Supabase
│   ├── components/ui/             shadcn/ui output
│   ├── components/shared/         StatusBadge, Money, Quantity, EstimateLabel, DataTable
│   ├── components/shared/form/    Fields and useActionForm, used by every form
│   ├── lib/
│   │   ├── supabase/              client.ts, server.ts, public.ts, database.types.ts
│   │   ├── auth/                  session.ts (getSession, requireRole, requirePageRole)
│   │   ├── units.ts, money.ts, dates.ts, errors.ts, env.ts
│   │   ├── validation.ts, pagination.ts
│   └── test/                      setup, factories
└── tests/
    ├── support/                   Clients and clean-up for tests that use the database
    ├── db/                        RLS and function tests through supabase-js
    └── e2e/                       Playwright
```

Rules: `app/` composes, `features/` owns domain code, `lib/` has no domain knowledge. A feature may import another feature's `queries.ts` types or components, never its internals. No generic "services", "repositories" or "managers" layers.

## 5. Decisions

### ADR-01 One Next.js application with Server Actions
Accepted. Reads in Server Components and writes in Server Actions remove a hand-written API. Route Handlers exist only for email confirmation and health.

### ADR-02 Database functions for state changes
Accepted. Confirming a sale touches three tables and must be atomic. The Supabase client cannot open a multi-statement transaction over HTTP, so the transaction lives in PostgreSQL. Alternative considered: a direct Postgres connection with Drizzle. Rejected because it would bypass RLS by default and add connection pooling concerns.

### ADR-03 Split public and private halves of a record
Accepted. RLS filters rows, not columns. A buyer must see a harvest lot but not its minimum price, so `harvest_lots` holds market facts and `harvest_lot_private` holds the farmer link and minimum price. `matches` and `match_private` follow the same idea. This is simpler to test than views.

### ADR-04 Matching engine in TypeScript, invariants in SQL
Accepted. Ranking is explanation-heavy and changes often, so it belongs in testable TypeScript. Compatibility and quantity rules are checked again in SQL when a proposal is made, so a wrong or forged ranking cannot create an invalid sale. The engine is one function behind one type, `MatchingEngine`, and each decision stores `engine_version`, so a later version can run beside it.

### ADR-05 No PostGIS in version 1
Accepted. Distances are between towns, from a table of about a dozen coordinates. The haversine formula times a road factor is enough and testable. Move to PostGIS or a routing API when farms have precise coordinates or the number of candidates needs spatial indexing.

### ADR-06 Cache Components enabled
Accepted. New Next.js apps enable it by default since 16.4 and it becomes the only documented direction in 17. Consequences the team must know:
- Reading cookies or the database outside `<Suspense>` fails the build. Put data in a child component.
- `export const dynamic`, `revalidate` and `runtime` are not allowed.
- Only shared reference data (towns, crops) uses `'use cache'`, through a cookie-free client.
- Pages are hidden, not unmounted, on navigation. Reset forms after success and close dialogs explicitly.
- Escape hatch for one stubborn route, only after trying the proper fix: `export const instant = false`, recorded in PROJECT_STATUS.

### ADR-07 Locale in the URL
Accepted. `/en`, `/ur`, `/ur-Latn`. Links are shareable in the reader's language and `<html lang dir>` is correct in the first response. The profile stores the preference for sign-in.

### ADR-08 Actions return codes, not sentences
Accepted. `next/root-params` does not work inside Server Actions yet, and business errors originate in SQL. Both return stable codes such as `INSUFFICIENT_QUANTITY`, and the client translates them.

### ADR-09 One organization per user, one role per organization
Accepted. A sole trader is an organization of one. Roles live on `profiles`, never in user-editable metadata. Multi-role organizations can be added with a membership table later.

### ADR-10 Realtime only for notifications
Accepted. It is the one place where waiting for a refresh hurts the demonstration. Everything else refreshes after actions.

### ADR-11 The deployed application never holds the secret key
Accepted. Every runtime operation works as the signed-in user. The secret key is used only by `npm run seed` on a developer's machine.

### ADR-12 Own VPS for the application, hosted Supabase for data
Accepted, the team's decision. One Next.js container per environment runs behind Caddy, built on the server from a packed local commit. One instance needs no shared cache or extra coordination. Consequences: we handle system updates, disk space and the domain ourselves, and a release interrupts the site for a few seconds. Running several instances later needs a shared cache handler and one `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` for all of them. Details in [DEPLOYMENT_VPS.md](DEPLOYMENT_VPS.md).

## 6. The 3D network

**Purpose:** show an agent or buyer how far produce travels and through whom.

**Version 1 design:** a stylized plane, not a map service. Each town's latitude and longitude is projected to x and z (scale longitude by the cosine of the central latitude, then fit the bounding box). Items in the same town are placed on a small ring so they do not overlap, and towns whose rings would cover each other are pushed apart (`spreadTowns`), so positions are approximate.

| Element | Shape | Meaning |
|---|---|---|
| Farm lot | Low cylinder | Height follows available quantity |
| Buyer requirement | Box | Height follows remaining quantity |
| Storage facility | Domed silo | Fill level shows capacity used |
| Vehicle base | Small wedge | Available vehicles |
| Route | Raised arc | Dashed when proposed, solid when confirmed, moving marker when in transit, muted when delivered |

Every shape also has a text label and icon, so colour is never the only signal. The labels are ordinary buttons in a layer over the picture, kept apart on the screen (`separateSigns`), so keyboard and screen readers reach them. With more than 80 elements only routes, towns and the selected element have one. Selecting an element opens a panel with its facts and a link to the record, if the role has a page for it. A sale with active shipments is shown by its shipments. drei's `Html` is not used: it moves its elements outside React and lost one of them in a test. Filters: crop, element type, my deals only.

**Data:** a server query returns plain nodes and links from the tables the user can already read. RLS is the only access rule, so there is no separate permission logic. Hard limit of 300 nodes, with a visible "showing the nearest 300" message. The reader's own deals come first, then the nearest elements. At most 300 sales and 300 shipments are read, newest first.

**Performance:** loaded with `next/dynamic` and `ssr: false` from a Client Component, `frameloop="demand"`, capped device pixel ratio, instanced meshes, no shadows, no external textures or fonts. Phones and devices without WebGL see the list view first.

**Accessible equivalent:** a "List" tab with the same nodes and routes in a table. Reduced-motion users get static markers.

**Upgrade path:** (1) district outlines from open boundary data, (2) real road geometry from a routing API, (3) a MapLibre basemap with a three.js layer. The node and link data contract stays the same.

## 7. Error handling and logging

| Layer | Behaviour |
|---|---|
| Expected business failure | Function raises a code, action returns `{ ok: false, code }`, UI explains and offers the next step |
| Validation failure | Field errors beside fields, focus moves to the first |
| Unexpected failure | Logged on the server with an id and no personal data, user sees a generic message with that id |
| Page failure | `error.tsx` in the route group with a retry button |
| Missing or forbidden record | `notFound()`. We do not reveal that a record exists |

Application logs stay on the VPS, up to 50 MB per service (`docker compose logs`). `audit_logs` keeps business events permanently.

## 8. Growth path

| Trigger | Change |
|---|---|
| Hundreds of open requirements per crop | Pre-filter in SQL by town distance before ranking |
| Precise farm locations | PostGIS and a routing API behind the same `distanceKm` function |
| Agents without connectivity | Offline draft queue; client-generated ids already make retries safe |
| Farmers want updates | SMS or WhatsApp adapter reading `notifications` |
| Storage booked by date | Replace the reserved counter with date-range allocations |
