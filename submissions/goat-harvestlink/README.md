# HarvestLink

**Hard work, self-reliance and fair economic opportunity → small farmers sell without knowing which buyer really leaves them the most → HarvestLink compares buyers by the money the farmer keeps, and nothing is sold without the farmer's yes.**

## Quaid's principle

Hard work, self-reliance and fair economic opportunity. A farmer who did the work should decide about the sale and know what it brings.

What we built differently because of it:

- **The farmer decides.** An offer cannot become a sale until the farmer's own answer is recorded. The database enforces this, not only the screen. "Accept" and "Decline" look the same, so the page does not push the farmer.
- **Buyers are ranked by what the farmer keeps**, not by the highest price.
- **Every cost is visible**, and every estimate is marked as an estimate.
- **Buyers never see** the farmer's name, lowest price or net return.

## The problem

Small farmers often sell through an agent and hear only a price per maund. Transport, storage, commission and spoilage are taken off later. The highest price can therefore bring the farmer less money than a nearer buyer, and the farmer finds out after the sale.

## Our solution

An agent registers the harvest for the farmer, who needs no phone and no account. HarvestLink compares the open requirements of buyers and shows what the farmer would keep from each one. The agent shows the best options to the farmer in Urdu, records the answer and sends the offer. After both sides agree, storage and vehicles are booked in the same place and each load is followed until it is delivered. At the end, the confirmed result stands beside the estimate.

Example from the sample data (250 maund of potatoes from Okara): the buyer in Multan offers the highest price, Rs 2,200 per maund, but the farmer keeps about Rs 8,700 more by selling to Faisalabad at Rs 2,190.

Prices, costs and businesses in the sample data are invented and labelled "Sample". They are not market data.

## Who benefits

- **Small farmers**: they see the real return and have the last word.
- **Agricultural agents**: one place for harvests, offers, storage and transport.
- **Buyers**: they find produce that fits their need.
- **Storage owners and transporters**: they receive requests for free space and vehicles.

## How to test it

There is no live link yet. The app needs Node.js 24 and a free [Supabase](https://supabase.com) project for its database.

1. Open a terminal in the `app` folder and run `npm ci`.
2. Create a Supabase project. Under Authentication, switch off "Confirm email".
3. Copy `.env.example` to `.env.local` and fill it in: the project URL, the publishable key and the secret key from Supabase, a password of your choice as `DEMO_USER_PASSWORD`, and the project reference as `SEED_CONFIRM`.
4. Create the tables: `npx supabase login`, then `npx supabase link --project-ref <reference>`, then `npx supabase db push`.
5. Load the sample data: `npm run seed`.
6. Start it: `npm run build`, then `npx next start`, and open http://localhost:3000.

Demo accounts, all with the password you chose in step 3:

| Role | Email |
| --- | --- |
| Agent | `agent@example.com` |
| Buyer | `buyer.lahore@example.com` |
| Storage owner | `storage@example.com` |
| Transporter | `transport@example.com` |
| Administrator | `admin@example.com` |

What to try:

1. Sign in as the agent. Open **Harvests**, choose the 250 maund of potatoes and press **Find buyers**. Compare the first option with the highest price, and open **See calculation**.
2. Press **Show to farmer** to see the page made for the farmer. Then propose the harvest to the Lahore buyer and record the farmer's answer.
3. In a private window, sign in as the Lahore buyer and accept the offer under **Matches**.
4. Back as the agent, open the sale and plan a load. The transporter then starts the trip and delivers it.
5. Change the language to **اردو** at the top of any page, also on a phone.
6. Open **Supply network** for the 3D view and the list.

The landing page also shows the comparison without signing in.

Tests: `npm test` runs the unit tests.

## Credits

- Next.js, React, TypeScript, Tailwind CSS, shadcn/ui and Radix UI, next-intl, Zod, Supabase, three.js with React Three Fiber and drei, Vitest and Playwright
- Icons: Lucide
- Fonts: IBM Plex Sans and Noto Nastaliq Urdu, from Google Fonts
- No photos and no quotes are used
- Claude Code helped to write and test the code
