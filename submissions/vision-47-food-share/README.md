# FoodShare Pakistan

## Quaid's principle
We chose **Discipline, duty and public service**. A food claim is a commitment to collect before the deadline. The project is designed to prevent duplicate trips and keep a record of completed and missed pickups. A deadline is only for coordinating pickup; volunteers must still check that food is safe before serving it.

## The problem
Volunteers at small community kitchens and local charities often learn about surplus food through phone calls and chat messages. They may not know the quantity, pickup deadline, or whether another group is already on its way. This can waste volunteers' time and leave good food unused.

## Our solution
FoodShare Pakistan is designed as an Urdu and English platform for coordinating surplus-food donations. The current UI includes a responsive landing page and Supabase email/password sign-in and donor/receiver registration screens. A Supabase migration and reusable services for donations, requests, private pickup details, and donation images have also been prepared. The migration has not yet been applied to a Supabase project, and the donation services are not connected to the placeholder pages. Registration validates profile fields and community-guideline acceptance; public Admin registration is not available. Pickup confirmation, duty records, role-protected routes, and Urdu/English localization are not implemented yet. Impact figures shown on the landing page are clearly labelled illustrative demo data, not real platform results.

## Who benefits
Community kitchens and local charities can coordinate pickups more clearly. Donors can share surplus food with less back-and-forth, and volunteer groups can avoid duplicate trips. The intended beneficiaries are the people served by those kitchens and charities.

## How to test it
From the `app` folder, run `npm install`, then `npm run dev` and open the local URL shown in the terminal. Explore the landing page sections and mobile navigation, then use the navigation to visit Login, Register, Available Donations, a donation detail page, each role dashboard, and Profile. Visit an unknown path to see the Not Found page.

To try authentication, copy `.env.example` to `.env` in the `app` folder and add your Supabase project URL and public anon/publishable key as `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Restart the dev server after changing environment variables. Without these values, auth forms show a configuration error. Before using donation services, apply the SQL migration in `app/supabase/migrations/` to a development Supabase project. Never put a Supabase service-role key in the frontend or commit a real `.env` file.

The migration defines profile and trusted role tables, donation/request data, Row Level Security policies, atomic request decisions, and a private image bucket. It grants the Donor/Receiver role from signup metadata only after validating that it is one of those two public roles; the metadata must never be treated as authorization by the frontend. The migration and services are local project files only until applied to a Supabase project. Donation pages, session context, protected dashboards, and role-aware navigation are not connected yet.

## Credits
Project concept and requirements: Vision 47 proposal. Frontend dependencies: React, React Router, Vite, Tailwind CSS, and Supabase JS. Hero photograph: Unsplash, [photo by Anna Pelzer](https://unsplash.com/photos/green-vegetable-salad-on-white-ceramic-bowl-xn7GvimQrk8).
