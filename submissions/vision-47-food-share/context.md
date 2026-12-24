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

Core database, Auth, and Storage foundations are implemented on Supabase.
The donor-management migration has been run against the configured project and
its four columns and three donor RPCs were verified. The receiver workflow,
mapping, and localization remain planned. Keep all backend services on
Supabase unless the user explicitly changes the architecture.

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
- Supabase email/password registration, sign-in, and local sign-out are
  separated from page components in `src/services/authService.js`.
- `AuthProvider` restores and persists Supabase sessions, subscribes to auth
  changes, and loads the user's profile and assigned roles from protected
  database tables. Authorization never trusts `user_metadata`.
- Protected routes redirect signed-out visitors to Login, restrict donor,
  receiver, and admin dashboards by database role, and show an Unauthorized
  page for authenticated users without the required role.
- Successful sign-in routes to the requested protected page or the dashboard
  associated with the assigned role. Public navigation and dashboards expose
  sign-out; Profile displays the signed-in user's database profile.
- Responsive Login and Register pages include client validation, loading,
  visible error/success feedback, password visibility controls, and shared
  auth-page/form components.
- Registration collects name, email, password, phone, city, Donor/Receiver
  choice, and community-guideline acceptance. Admin is not an allowed public
  signup role; the service independently rejects roles outside donor/receiver.
- Signup returns the same neutral acknowledgement for existing and new email
  addresses, and uses a non-persistent Supabase client so immediate signup
  sessions are not exposed through the app's shared auth state. Provider-level
  anti-enumeration still depends on verifying email confirmation in Supabase.
- `.env.example` contains empty Supabase URL and public anon-key fields.
- Registration stores the chosen public role in user-editable Supabase
  `user_metadata.requested_role`. The database signup trigger restricts this
  to donor or receiver, creates the profile and role assignment, and the
  frontend reads the trusted `user_roles` table for access decisions.
- Admin is excluded from public registration. Trusted operators must assign
  admin in Supabase; there is no client-side role-grant path.
- The admin dashboard is a read-only workspace that loads recent profiles,
  donations, requests, donation events, and audit entries from RLS-protected
  tables, with exact totals and a pending-request count. Admin access still
  requires the trusted `admin` role in `user_roles`.
- Focused Node tests cover registration/login/logout service behavior,
  persistent-session settings, trusted-role loading, route access, and
  donation/image validation.
- README and `submission.yml` document the current feature status. The
  migration has been applied to the configured Supabase project and schema
  objects have been verified with read-only checks.
- A versioned Supabase migration defines trusted profiles and roles, donations,
  requests, private pickup details, event history, RLS policies, atomic request
  decisions, signup profile provisioning, and a private donation-image bucket.
- Reusable Supabase service modules cover donation listings/creation/updates,
  request creation and decisions, private pickup details, and image uploads,
  temporary URLs, and deletion. Input checks and storage path validation are
  covered by focused Node tests.
- Donor dashboard now loads the authenticated donor's own listings, creates
  private signed image previews, displays expiration/pickup/storage/allergen
  details, and offers edit and soft-remove actions. Donor-only create/edit
  routes provide validated forms for food, quantity, schedule, pickup area,
  safety disclosures, private address/instructions, and images.
- Donor service workflow creates an unpublished listing, saves private pickup
  details, uploads an image, stores its owner-scoped path, and publishes only
  through the database RPC. Edits unpublish before mutation and republish
  after validation; removal is a soft cancellation blocked by open requests.
  The database migration also tightens RLS, validates expiration and safety
  disclosures, and checks image existence before publishing.
- The donor-management migration
  (`20261223224500_donor_donation_management.sql`) has been run against the
  configured project. A read-only check verified all four donor columns and
  the `publish_donation`, `prepare_donation_edit`, and `cancel_donation` RPCs.
  The end-to-end donor workflow still needs a live approved donor account test.
- The scaffold/landing page (`7223ea3`) and authentication (`83201a8`) work
  and Supabase database/Storage foundation (`35f6ede`) were pushed to the
  `vision-47-food-share` branch. Current auth-state and protected-route work is
  uncommitted.

### Not implemented yet

- Testing live signup/profile provisioning and role access with approved test
  accounts; schema objects, RLS policy counts, triggers, RPCs, and Storage
  bucket were verified without creating accounts.
- Verifying Supabase deployment headers, Auth email-confirmation settings,
  redirect URLs, and live role/RLS behavior remains an operator check.
- Applying and verifying the donor-management migration, then testing donor
  flows and RLS/Storage behavior with approved test accounts.
- Public receiver browsing, donation requests, pickup-code confirmation, and
  expiry/missed-pickup processing.
- Admin moderation, Leaflet map, Urdu/English localization, standalone
  food-safety guidance/receiver inspection screens, and live workflow/RLS tests.
- Public `/donations` and donation detail routes still lead to placeholders.

Do not present any item in the “Not implemented” list as a working feature.
Update the submission feature list when functionality changes.

## Routes currently present

Declared in `app/src/app/App.jsx`:

| Route | Current state |
| --- | --- |
| `/` | Implemented landing page |
| `/login` | Supabase email/password sign-in form; requires project environment variables |
| `/register` | Supabase sign-up form for Donor/Receiver; requires project environment variables |
| `/auth/redirect` | Routes signed-in account using requested return path or database role |
| `/unauthorized` | Access-denied page with a safe return link |
| `/donor/dashboard` | Donor-only listing management; requires Supabase configuration and an assigned donor role |
| `/donor/donations/new` | Donor-only validated create/publish form |
| `/donor/donations/:donationId/edit` | Owner-scoped edit/republish form |
| `/receiver/dashboard` | Protected by receiver role; displays account profile and donation link |
| `/admin/dashboard` | Protected by trusted admin role; read-only overview of accounts, donations, requests, and recorded activity |
| `/donations` | Placeholder |
| `/donations/:donationId` | Placeholder |
| `/profile` | Protected account profile read from Supabase |
| unmatched path | Not Found placeholder |

Supabase Auth session persistence is enabled. Account roles come from
`user_roles` under RLS. Dashboard route checks are a user-experience layer;
database access must continue to rely on the migration's RLS policies.

## Code map

All paths below are relative to `submissions/vision-47-food-share/app/`.

- `src/main.jsx` — React entry point and `BrowserRouter`.
- `src/app/App.jsx` — route declarations.
- `src/context/AuthContext.jsx` — persistent Supabase session, account profile,
  trusted role state, sign-out, and refresh handling.
- `src/components/auth/ProtectedRoute.jsx` — sign-in and role-based route
  protection.
- `src/components/auth/SignOutButton.jsx` — shared logout control with errors.
- `src/components/dashboard/DashboardWelcome.jsx` — donor/receiver dashboard
  account summary without fabricated impact totals.
- `src/components/donations/DonorDonationForm.jsx` — validated donation
  create/edit form and safety disclosures.
- `src/pages/AuthRedirectPage.jsx` and `UnauthorizedPage.jsx` — post-login and
  access-denied routing.
- `src/pages/HomePage.jsx` — landing page sections and content.
- `src/pages/DonorDashboardPage.jsx` — authenticated donor listings, signed
  image previews, and remove/edit actions.
- `src/pages/DonorDonationFormPage.jsx` — donor create/edit route and private
  pickup-detail loading.
- `src/pages/*Page.jsx` — route-level screens.
- `src/components/common/Icon.jsx` — small local inline SVG icon set.
- `src/components/common/PagePlaceholder.jsx` — shared placeholder screen.
- `src/components/layout/PrimaryNavigation.jsx` — responsive public navbar.
- `src/components/layout/SiteFooter.jsx` — public footer.
- `src/layouts/PublicLayout.jsx` — shared public page shell.
- `src/layouts/DashboardLayout.jsx` — role-filtered dashboard navigation.
- `src/index.css` and `tailwind.config.js` — global styles and design tokens.
- `src/config/supabase.js` — reads Supabase environment settings.
- `src/lib/supabaseClient.js` — lazy Supabase JS client creation.
- `src/services/authService.js` — email/password sign-in and signup requests.
- `src/utils/authAccess.js` — role checks and role-to-dashboard routing.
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
  schema, RLS, RPC, signup trigger, and Storage migration; applied to the
  configured Supabase project on 2026-12-23. Read-only checks confirmed 8
  tables, 3 enum types, RLS on all 8 tables, 18 policies, 9 required triggers,
  both decision RPCs, and the `donation-images` bucket.
- `supabase/migrations/20261223224500_donor_donation_management.sql` — donor
  listing safety/publication, RLS, request gating, and owner-checked
  publish/edit/cancel RPCs; run against the configured Supabase project and
  verified by checking four columns and three RPCs.
- `supabase/functions/` — reserved for future Edge Functions.
- `tests/authValidation.test.js`, `tests/authFlows.test.js`, and
  `tests/authAccess.test.js` — auth validation, mocked service flows, role
  access, and dashboard routing.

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
- `npm run build` succeeds; the latest build still reports a large initial
  JavaScript chunk and a Supabase dynamic/static import warning.
- Browser check confirmed the hero image loaded, the mobile menu opens/closes,
  in-page navigation scrolls to the anchor, and there is no horizontal overflow
  at tested desktop/mobile widths.
- Browser check confirmed registration validation, absence of an Admin option,
  explicit missing-Supabase-config feedback, and login configuration errors.
- Supabase REST/PostgREST errors preserve their backend message and code in
  app-facing service errors, rather than collapsing plain-object errors to a
  generic request-failed message.
- A `donation_private_details` upsert also updates its `donation_id` conflict
  key. Grant authenticated users UPDATE on that column only; RLS still checks
  donor ownership. Apply migration
  `20261224003000_private_pickup_upsert_permissions.sql` to the configured
  Supabase project before retrying the form.
- Receiver pages now browse active public listings, filter by food/category/
  pickup area, display full public food/safety details, submit requests, and
  show status/history. Accepted requests load private pickup details through
  the existing participant RLS policy; pending requests can be canceled only
  through the receiver-owned RPC.
- Apply `20261224010000_receiver_request_management.sql` before testing live
  receiver requests. It adds server-side aggregate quantity enforcement and
  the owner-checked request-withdrawal RPC.
- Request lifecycle now covers pending → accepted → ready_for_pickup →
  completed, with pending rejected/withdrawn branches. Donor and receiver
  completion confirmations are both required; RPC transactions lock the
  donation/request rows, write transition timestamps, and append donation
  events. Apply `20261224020000_request_lifecycle_schema.sql` before
  `20261224021000_request_lifecycle_rpcs.sql`.
- Partial completion now subtracts fulfilled amounts from inventory, reopens
  still-valid donations with remaining quantity, and enforces pending requests
  against remaining rather than original quantity. Migration
  `20261224022000_partial_donation_fulfillment.sql` also backfills completed
  request quantities and reopens eligible donations completed under the
  previous behavior.
- Available-donation cards now show a live pickup countdown, highlight
  deadlines within three hours, include preparation/storage details and a
  non-safety-verification warning, sort by pickup deadline, and hide listings
  as pickup or food-expiry times pass. The details page also disables requests
  as soon as its listing becomes ineligible.
- Donor dashboard includes incoming request review and accept/reject/ready/
  pickup-confirm actions. Receiver dashboard shows private pickup instructions
  to accepted participants and lets them confirm collection.
- `npm test` passes 41 auth, role, donation validation, donor/receiver workflow
  orchestration, Supabase error handling, and storage validation tests.
- Registration account-enumeration paths are covered by focused mocked tests;
  duplicate-email responses receive the same public acknowledgement, while
  other Auth errors remain visible.
- Playwright with mocked Supabase endpoints exercised signup confirmation,
  login success/failure, donor/receiver/admin route access, spoofed metadata,
  reload persistence, unauthorized handling, and logout. No live account was
  created; schema-level migration checks passed against the configured
  Supabase project.
- Auth pages have no horizontal overflow at tested 375px mobile and 1440px
  desktop widths.
- `npm test` passes the focused authentication, donation input, and Storage
  validation tests.
- Browser console had no errors in the final checked render.
- No dedicated lint script exists yet.
- Local Vite server on port 5173 was used for browser validation.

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

1. Configure local `.env` values for the same Supabase project and verify real
   signup/profile provisioning, role access, and Storage behavior only with
   approved test accounts; never commit credentials.
2. Review and apply the donor-management migration to the configured project,
   then verify columns, RLS policies, RPCs, and image access.
3. Test donor create/edit/publish/cancel flows using approved test accounts;
   then build receiver browsing and request workflows.
4. Implement safe pickup-code confirmation, completed/missed handover history,
   and admin moderation.
5. Add food-safety guidance, maps, and Urdu/English support.
6. Add focused authorization/workflow tests, update documentation and actual
   submission features, then verify the production build and responsive UI.
