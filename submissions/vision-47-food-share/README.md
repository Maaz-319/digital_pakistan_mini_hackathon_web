# FoodShare Pakistan

## Quaid's principle
We chose **Discipline, duty and public service**. A food claim is a commitment to collect before the deadline. The project is designed to prevent duplicate trips and keep a record of completed and missed pickups. A deadline is only for coordinating pickup; volunteers must still check that food is safe before serving it.

## The problem
Volunteers at small community kitchens and local charities often learn about surplus food through phone calls and chat messages. They may not know the quantity, pickup deadline, or whether another group is already on its way. This can waste volunteers' time and leave good food unused.

## Our solution
FoodShare Pakistan is designed as an Urdu and English platform for coordinating surplus-food donations. The app includes a responsive landing page, Supabase email/password sign-in and donor/receiver registration, persistent sessions, and protected profile and role-based dashboards. Donors have a listing workflow to create, view, edit, publish, and remove donations, with private pickup details and Supabase Storage images. Receivers can browse active listings, search and filter them, submit quantity-limited requests, and review or cancel pending requests. Available listings sort by pickup urgency, show a live remaining-time indicator, and highlight deadlines within three hours. Donors can accept or reject requests, mark accepted requests ready for pickup, and confirm collection; a request completes only after both donor and receiver confirm. Completed requests decrement the donation's remaining inventory, so unclaimed food can be requested while the pickup window is open. These state changes use transactional Supabase PostgreSQL RPCs, not Firestore. Exact pickup details are shown only to eligible participants after a request is accepted. The workflow requires storage and allergen disclosures, a donor food-safety attestation, and valid preparation, expiry, and pickup times; it does not claim that FoodShare independently verifies food safety. Supabase loads account profiles and trusted role assignments from PostgreSQL; user-editable metadata is not used for authorization. The admin dashboard is a protected, read-only view of account, donation, request, and recorded activity data. Public Admin registration is not available. Pickup confirmation codes, duty records, and Urdu/English localization are not implemented yet. Impact figures on the landing page are clearly labelled illustrative demo data, not real platform results.

Donors enter one pickup location by searching for a place, using browser location, or clicking the Leaflet/OpenStreetMap map. Place searches are submitted manually to OpenStreetMap Nominatim (not sent while typing); the form discloses this. Exact coordinates and the written address are kept in the RLS-protected private pickup table and shown to the donor and eligible request participants. Public listing maps use only coarse rounded markers, and receivers browse those markers without separate nearby-radius or area filters.

## Who benefits
Community kitchens and local charities can coordinate pickups more clearly. Donors can share surplus food with less back-and-forth, and volunteer groups can avoid duplicate trips. The intended beneficiaries are the people served by those kitchens and charities.

## How to test it
From the `app` folder, run `npm install`, then `npm run dev` and open the local URL shown in the terminal. Explore the landing page sections and mobile navigation, then visit Login, Register, the Donor dashboard and create/edit forms, Available Donations and a donation detail page, the Receiver request dashboard, the Admin dashboard, and Profile. Visit an unknown path to see the Not Found page.

To try authentication, copy `.env.example` to `.env` in the `app` folder and add your Supabase project URL and public anon/publishable key as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Restart the dev server after changing environment variables. Without these values, protected routes and auth forms show a configuration error. Ensure your environment points to the Supabase project where the migration has been applied; apply and verify it separately before using a different project. Never put a Supabase service-role key in the frontend or commit a real `.env` file.

## Deploy to Vercel

Import the GitHub repository into Vercel and set the project root to `submissions/vision-47-food-share/app`. Vercel detects Vite and uses `npm run build` with `dist` as the output directory. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the Vercel project's environment variables for each deployment environment. Use only the public anon/publishable key, never a service-role key. The app's `vercel.json` rewrites client-side routes to `index.html`.

To access the admin dashboard, sign up normally as a Donor or Receiver first. In the Supabase Dashboard SQL Editor, a trusted project operator can assign the admin role to that account (replace the email with the signup email):

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'::public.app_role
from auth.users
where lower(email) = lower('YOUR_SIGNUP_EMAIL')
on conflict (user_id, role) do nothing;
```

Then sign out and sign back in and open `/admin/dashboard`. Do not share an account password or service-role key; this app does not provide a client-side way to grant admin access.

The core migration defines profiles and trusted roles, donation/request data, Row Level Security policies, atomic request decisions, and a private image bucket. It is applied to the configured Supabase project; read-only checks previously confirmed all eight tables have RLS, all 18 core policies, nine required triggers, both decision RPCs, three enum types, and the `donation-images` bucket. The donor-management migration at `app/supabase/migrations/20261223224500_donor_donation_management.sql` adds the draft/publish workflow, safety disclosures, tighter listing and image policies, and owner-checked edit/cancel RPCs. It has now been run against the configured project; a read-only check confirmed all four donor columns and all three donor RPCs. Apply the follow-up migrations in timestamp order to the same project: `20261224003000_private_pickup_upsert_permissions.sql`, `20261224010000_receiver_request_management.sql`, `20261224020000_request_lifecycle_schema.sql`, `20261224021000_request_lifecycle_rpcs.sql`, `20261224022000_partial_donation_fulfillment.sql`, and `20261224023000_private_pickup_coordinates.sql`. Apply the lifecycle schema as its own migration transaction before applying the RPC migration, because the latter uses the new `ready_for_pickup` enum state. The partial-fulfillment migration tracks fulfilled quantities, reopens listings with remaining food, and repairs previously completed partial donations using their completed request quantities. The private-pickup-coordinates migration stores exact map coordinates under the existing private-table RLS policy and rounds public listing markers. The lifecycle RPCs enforce transactional accept/reject/withdraw/ready/confirm actions, a single active reservation, two-party pickup confirmation, transition timestamps, and event history. RLS continues to restrict private pickup details to eligible participants. The donor and receiver workflows have not yet been exercised end to end with live accounts. A database trigger provisions only Donor or Receiver roles from signup metadata. The frontend reads role assignments from `user_roles`; it never authorizes from user-editable metadata. Admin roles must be provisioned by a trusted operator directly in Supabase; clients have no permission to grant roles. Real signup/profile provisioning remains untested with live accounts.

## Credits
Project concept and requirements: Vision 47 proposal. Frontend dependencies: React, React Router, Vite, Tailwind CSS, Supabase JS, Leaflet, and React Leaflet. Map tiles and attribution: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Hero photograph: Unsplash, [photo by Anna Pelzer](https://unsplash.com/photos/green-vegetable-salad-on-white-ceramic-bowl-xn7GvimQrk8).
