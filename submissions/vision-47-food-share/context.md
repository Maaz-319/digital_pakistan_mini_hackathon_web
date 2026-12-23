# FoodShare Pakistan — Project Context

> Living handoff for future contributors and agents. Update the implementation
> status, decisions, and next steps here as the project changes.

## Project at a glance

- **Project:** FoodShare Pakistan
- **Team:** Vision 47
- **Hackathon problem:** 6 — Discipline and civic responsibility
- **Chosen principle:** Discipline, duty and public service
- **Tagline:** Share Food. Spread Hope.
- **Submission folder:** `submissions/vision-47-food-share/`
- **Application folder:** `submissions/vision-47-food-share/app/`

FoodShare is a proposed food-rescue platform connecting people and
organizations with surplus food to community kitchens, local charities, and
other receivers who can use it. It aims to replace scattered calls and chat
messages with clear donation details, accountable requests, and coordinated
handover.

## Problem and intended users

Small community kitchens and local charities often hear about surplus food
through phone calls or chat messages. They may not know how much food is
available, when it must be collected, or whether another group is already
travelling to collect it. This can waste volunteers' time and leave good food
unused.

The three application roles are:

1. **Donor** — a person or organization sharing surplus food.
2. **Receiver** — a community kitchen, charity, or volunteer group requesting
   food.
3. **Admin** — a trusted moderator managing users, listings, and platform
   activity.

## Product scope and intended features

### Core workflows

- Register and sign in; choose or manage the Donor and Receiver role(s).
- Create, edit, publish, and manage a food donation.
- Include food name/type, quantity and unit, preparation time, allergens,
  pickup area, and a collection deadline.
- Browse available donations; order by urgency and hide expired listings.
- Submit a request for a donation; let the donor accept or reject it.
- Prevent more than one receiver from claiming the same donation.
- Confirm a completed pickup/handover with a pickup code.
- Show donation and request history, including completed and missed pickups.
- Provide admin moderation and management tools.
- Present simple Urdu and English interfaces suitable for basic phones and
  slower internet connections.
- Display clear food-safety information.

### Trust, safety, and product rules

- A pickup deadline coordinates collection; it **does not prove that food is
  safe**. Receivers must inspect food before accepting and serving it.
- Do not imply that actual donations, users, partner organizations, or
  beneficiaries exist until verified live data is available.
- All sample landing-page impact numbers are explicitly illustrative demo data,
  not real platform results.
- Keep exact pickup details private; expose only an approximate pickup area on
  public listings.
- Treat a food claim as a commitment: define missed-pickup handling and record
  completed/missed handovers.

## Agreed technology and architecture

### Frontend

- React + Vite
- JavaScript / JSX
- Tailwind CSS
- React Router

### Planned backend and mapping

- **Supabase is the sole backend platform for this project.**
- Supabase Auth for accounts and sessions.
- Supabase PostgreSQL for application data, with Row Level Security (RLS).
- Supabase Storage for donation images, protected by storage policies.
- Supabase Edge Functions and/or database RPCs for trusted operations that
  need atomicity or server-side secrets.
- Leaflet + OpenStreetMap for maps, with required attribution.

Database, storage, and mapping integrations above are **planned or in
progress**; keep all backend services on Supabase unless the user explicitly
changes the architecture.

### Proposed database entities

Use reviewed, versioned Supabase migrations to define tables such as:

- `profiles` — public display/organization information and language preference,
  linked to the Supabase Auth user.
- `user_roles` — donor/receiver/admin roles; admin assignment is trusted-only.
- `donations` — donor, food details, quantity, preparation/expiry/deadline,
  approximate location, and lifecycle status.
- `donation_private_details` — exact pickup address/instructions, separately
  protected from public listing data.
- `donation_requests` — receiver, donation, requested quantity, message, and
  request status.
- `pickup_confirmations` — accepted request, hashed/expiring pickup code, and
  completion metadata.
- `donation_events` — append-only history for relevant status changes.
- `admin_audit_log` — moderation and administrative actions.

Finalize columns, constraints, indexes, status transitions, retention, and RLS
policies before implementing these tables. Donation acceptance must be atomic so
concurrent requests cannot both claim the same available donation.

## Current implementation status

### Implemented

- React/Vite application scaffold with Tailwind and React Router.
- Public and dashboard layouts; shared placeholder component and reusable
  navigation/footer elements.
- Responsive FoodShare landing page with:
  - mobile navigation;
  - brand tagline and hero;
  - how-it-works steps;
  - food donation categories;
  - donor and receiver participation sections;
  - calls to action and footer;
  - explicitly labelled illustrative impact metrics.
- Supabase environment-variable configuration at
  `app/src/config/supabase.js`; a lazy Supabase JS client is created only when
  URL and public anon key are available.
- Supabase email/password sign-in and registration service functions are
  separated from the page components in `src/services/authService.js`.
- Responsive Login and Register pages include client validation, loading,
  visible error/success feedback, password visibility controls, and shared
  auth-page/form components.
- Registration collects name, email, password, phone, city, Donor/Receiver
  choice, and community-guideline acceptance. Admin is not an allowed public
  signup role; the service independently rejects roles outside donor/receiver.
- `.env.example` contains empty Supabase URL and public anon-key fields.
- Registration stores the chosen role in user-editable Supabase
  `user_metadata.requested_role` as a request/profile detail only. It must not
  be trusted for authorization; trusted roles and RLS remain future work.
- Focused Node tests cover auth form validation, the no-public-admin guard, and
  donation/image validation.
- README and `submission.yml` reflect the current scaffold, landing page, and
  authentication screens.
- A versioned Supabase migration defines trusted profiles and roles, donations,
  requests, private pickup details, event history, RLS policies, atomic request
  decisions, signup profile provisioning, and a private donation-image bucket.
- Reusable Supabase service modules cover donation listings/creation/updates,
  request creation and decisions, private pickup details, and image uploads,
  temporary URLs, and deletion. Input checks and storage path validation are
  covered by focused Node tests.
- The scaffold/landing page (`7223ea3`) and authentication (`83201a8`) work
  were pushed to the `vision-47-food-share` branch. The current database and
  Storage foundation remains uncommitted.

### Not implemented yet

- Applying the local Supabase migration to a live/development project and
  verifying its policies against real Supabase roles and data.
- Trusted role provisioning, auth state context, protected routes, sign-out,
  and enforcing role-based access.
- Connecting the available donation/request services to donation forms and
  dashboards; pickup-code confirmation and expiry/missed-pickup processing.
- Admin functionality, Leaflet map, Urdu/English localization, food-safety
  screens, and workflow/RLS tests.
- Donation-related landing-page links still lead to placeholder pages.

Do not present any item in the “Not implemented” list as a working feature.
Update the submission feature list when functionality changes.

## Routes currently present

Declared in `app/src/app/App.jsx`:

| Route | Current state |
| --- | --- |
| `/` | Implemented landing page |
| `/login` | Supabase email/password sign-in form; requires project environment variables |
| `/register` | Supabase sign-up form for Donor/Receiver; requires project environment variables |
| `/donor/dashboard` | Placeholder |
| `/receiver/dashboard` | Placeholder |
| `/admin/dashboard` | Placeholder |
| `/donations` | Placeholder |
| `/donations/:donationId` | Placeholder |
| `/profile` | Placeholder |
| unmatched path | Not Found placeholder |

Dashboard navigation is preview-only. Login/signup call Supabase Auth when
configured, but application-wide session state and role authorization are not
connected.

## Code map

All paths below are relative to `submissions/vision-47-food-share/app/`.

- `src/main.jsx` — React entry point and `BrowserRouter`.
- `src/app/App.jsx` — route declarations.
- `src/pages/HomePage.jsx` — landing page sections and content.
- `src/pages/*Page.jsx` — route-level screens.
- `src/components/common/Icon.jsx` — small local inline SVG icon set.
- `src/components/common/PagePlaceholder.jsx` — shared placeholder screen.
- `src/components/layout/PrimaryNavigation.jsx` — responsive public navbar.
- `src/components/layout/SiteFooter.jsx` — public footer.
- `src/layouts/PublicLayout.jsx` — shared public page shell.
- `src/layouts/DashboardLayout.jsx` — preview dashboard shell.
- `src/index.css` and `tailwind.config.js` — global styles and design tokens.
- `src/config/supabase.js` — reads Supabase environment settings.
- `src/lib/supabaseClient.js` — lazy Supabase JS client creation.
- `src/services/authService.js` — email/password sign-in and signup requests.
- `src/services/donationService.js` — donation listing, creation, and updates.
- `src/services/donationRequestService.js` — request creation and donor decisions.
- `src/services/donationPrivateDetailsService.js` — protected exact pickup details.
- `src/services/donationImageService.js` — private image upload, signed URLs,
  and deletion.
- `src/services/supabaseServiceHelpers.js` — explicit Supabase error and
  authenticated-user handling.
- `src/hooks/useAuthAction.js` — shared auth-form loading/error/success state.
- `src/utils/authValidation.js` — login and registration validation.
- `src/utils/donationValidation.js` and `src/utils/storageValidation.js` —
  donation and storage input validation.
- `src/components/auth/` — shared auth layout, fields, and feedback components.
- `supabase/migrations/20261223201500_foodshare_core.sql` — current local
  schema, RLS, RPC, signup trigger, and Storage migration; not yet applied to a
  Supabase project.
- `supabase/functions/` — reserved for future Edge Functions.
- `tests/authValidation.test.js` — focused validation and admin-role guard tests.

Other reserved folders include `assets`, `components/forms`, `context`,
`features`, `hooks`, `i18n`, `lib`, `services`, `styles`, `utils`, and `public`.

## Local development and verification

Run commands from the `app/` folder:

```powershell
npm install
npm run dev
npm run build
```

Current verification record:

- `npm install @supabase/supabase-js` completed; npm reported 0 vulnerabilities.
- `npm run build` succeeds with route-level auth code splitting and no chunk-size warning.
- Browser check confirmed the hero image loaded, the mobile menu opens/closes,
  in-page navigation scrolls to the anchor, and there is no horizontal overflow
  at tested desktop/mobile widths.
- Browser check confirmed registration validation, absence of an Admin option,
  explicit missing-Supabase-config feedback, and login configuration errors.
- Mocked Supabase Auth responses exercised signup confirmation, login success,
  request payload role metadata, and the submit loading state. No live Supabase
  project credentials are configured, so actual provider authentication has
  not been tested.
- Auth pages have no horizontal overflow at tested 375px mobile and 1440px
  desktop widths.
- `npm test` passes the focused authentication, donation input, and Storage
  validation tests.
- Browser console had no errors in the final checked render.
- No dedicated lint script exists yet.
- The temporary local Vite server used for browser validation was stopped.

Re-run validation after changing code; do not assume this historical result
covers future changes.

## Working agreements for future contributors

- Make changes only inside `submissions/vision-47-food-share/`.
- Keep this file current when scope, implementation status, design decisions, or
  next steps change.
- Keep README instructions and `submission.yml` aligned with functionality that
  actually works.
- Do not fabricate impact, donation, or beneficiary claims.
- Do not expose private pickup details or privileged Supabase secrets in the
  browser. A Supabase public anon/publishable key may be used client-side only
  with correct RLS; never expose a service-role key.
- The user specified this feature-wise Git workflow: when they request the next
  feature, first validate and commit/push all previously completed work to their
  own fork, then begin the new feature.
- Before any push, confirm the `origin` remote points to the user's fork, never
  the organizers' repository. The user confirmed that the repository already
  cloned in this workspace is their fork, so its existing `origin` is the
  intended push destination. Use the `vision-47-food-share` working branch.
- The user approved using their configured Git author identity for commit
  metadata after being advised that the commit email may be visible on GitHub.

## Suggested next steps

1. Apply the local migration to a development Supabase project; inspect the
   resulting schema, trigger behavior, storage policies, and RLS with donor,
   receiver, and admin test accounts.
2. Configure local `.env` values and verify auth signup against that project;
   never commit credentials.
3. Implement auth state context, sign-out, and protected role-aware routes.
4. Build donation creation/management and receiver browsing/request workflows
   using the new services.
5. Implement safe pickup-code confirmation, completed/missed handover history,
   and admin moderation.
6. Add food-safety guidance, maps, and Urdu/English support.
7. Add focused authorization/workflow tests, update documentation and actual
   submission features, then verify the production build and responsive UI.
