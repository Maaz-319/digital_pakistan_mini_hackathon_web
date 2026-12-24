# FoodShare Pakistan — Project Description

## Overview

FoodShare Pakistan is a web platform for coordinating surplus-food donations
between donors and community kitchens, charities, and volunteer groups. It
replaces scattered calls and chat messages with structured food listings,
quantity-aware requests, pickup coordination, and a shared record of request
outcomes. The project is Team Vision 47's response to hackathon problem 6 and
reflects the principle **“Discipline, duty and public service.”**

## Problem and purpose

Small community organizations often hear about surplus food informally. The
amount, pickup deadline, and whether someone has already claimed it may be
unclear. That uncertainty can waste volunteer time and leave useful food
uncollected. FoodShare gives donors and receivers a common place to publish
available food, request a suitable amount, and coordinate collection.

The application has three account roles:

- **Donor:** creates and manages food donations and responds to requests.
- **Receiver:** finds available donations, requests quantities, and tracks
  pickups.
- **Admin:** a trusted, operator-provisioned role for administrative access.
  Public registration cannot create an Admin account; the admin dashboard is
  currently a placeholder.

## Application features

### Accounts and access

- Email/password sign-up and sign-in use Supabase Auth.
- Registration supports Donor and Receiver accounts, with form validation,
  visible loading and error feedback, and a sign-out flow.
- Supabase sessions persist across visits. Account profiles and trusted roles
  are loaded from the database.
- Protected routes guide signed-out users to sign in and restrict dashboards
  by assigned role. The frontend does not use editable user metadata to grant
  access.

### Donations and pickup workflow

- Donors can create, edit, publish, and soft-remove donation listings.
- Listings capture food details, category, quantity and unit, preparation and
  expiry times, pickup deadline, safety disclosures, and image.
- Donors can provide one pickup location by searching for a place, using the
  browser's location, or selecting a point on the map.
- Receivers can search and filter active donations, browse map markers, and
  submit requests for a quantity that does not exceed the available amount.
- Listings are ordered by pickup urgency and show time-sensitive availability.
- Donors can accept or reject a request, mark an accepted request ready for
  pickup, and confirm handover. Receivers can withdraw a pending request and
  confirm collection. Pickup is complete only after both parties confirm.
- Completed requests reduce the donation's remaining quantity. If some food
  remains, the listing can become available for another request before its
  pickup window closes.
- Receivers can see exact pickup details only after the request reaches an
  eligible accepted state; donors can access their own pickup information.

### Public experience

- Responsive landing page with mobile-friendly navigation, project
  information, donation categories, and donor/receiver calls to action.
- Donation listings include search, category filters, image previews, urgency
  sorting, and approximate public map markers.
- Impact numbers on the landing page are labelled as illustrative demo data,
  not real service results.

## Privacy, safety, and trust

The frontend is built with React and Vite. Supabase provides authentication,
PostgreSQL data, Row Level Security (RLS), database functions for guarded
transactions, and private image storage. Versioned migrations define the
application schema and enforce access rules at the database layer.

Exact pickup addresses and coordinates are stored separately from public
listing data. Public map markers use coarse coordinates; exact coordinates
and instructions are restricted by database policies and exposed only to
eligible participants. Donation images use a private storage bucket and
temporary signed URLs.

The donation workflow asks donors for allergen/storage disclosures and a
food-safety attestation. These disclosures do not mean FoodShare independently
verifies food safety. A pickup deadline coordinates collection; receivers
remain responsible for inspecting food before serving it. Place searches are
submitted manually to OpenStreetMap Nominatim, and the form informs users of
that request.

## Technology

- React 19, JavaScript/JSX, Vite, and Tailwind CSS
- React Router for page and dashboard routes
- Supabase JS, Supabase Auth, PostgreSQL, RLS, RPCs, and Storage
- Leaflet and React Leaflet for maps; OpenStreetMap map data and attribution
- Node's built-in test runner for focused service, validation, access, and
  workflow tests

## Run locally

From the `app/` directory:

1. Install dependencies with `npm install`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in a local `.env`
   file using the Supabase project's URL and public anon/publishable key.
   Never put a service-role key in the frontend or commit a real `.env` file.
3. Apply the project's SQL migrations to the Supabase project in timestamp
   order, then start the app with `npm run dev`.
4. Run `npm test` for the focused Node test suite or `npm run build` for a
   production build.

The app's authentication and data-backed workflows require a correctly
configured Supabase project and applied migrations. Without the environment
variables, the app reports its configuration problem rather than silently
pretending that authentication or data operations succeeded.

## Current scope and known limitations

The donor and receiver workflows are implemented in the application and
backed by versioned migrations, but a complete end-to-end run with live
approved accounts still needs to be performed. Production Supabase Auth
settings, redirect URLs, and live RLS behavior also require operator
verification. Admin moderation tools, pickup confirmation codes, missed-pickup
processing, and Urdu/English localization are not implemented. Food safety is
not independently certified by the platform.

## Credits

Project concept and requirements: Vision 47 proposal. Map data and tiles:
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Hero
photograph: Unsplash, photo by
[Anna Pelzer](https://unsplash.com/photos/green-vegetable-salad-on-white-ceramic-bowl-xn7GvimQrk8).
