# Fixly: not fixed until you say so

## Quaid's principle
Discipline, duty and public service. Fixly makes both sides keep their duty: the citizen reports honestly (one report per problem, 5 a day, duplicate check) and the department must answer. A complaint is never closed by the department alone. Only the person who reported it can confirm the repair, and repairs left unanswered for 72 hours go to the admin.

## The problem
Residents of Lahore see garbage piles, broken roads, water and power faults, and nobody tells them what happened after they report. Reports are lost, or "closed" without the problem being fixed.

## Our solution
A civic complaint platform with three roles:
- **Citizen**: report with photos and a map pin, see nearby issues, upvote, follow a timeline, confirm "Yes, fixed" or "Still broken".
- **Department** (one account per department): dashboard with live numbers, an Active / Resolved complaints list, and a work page per complaint.
- **Admin**: dashboard, review of disputed or unanswered cases, access management, activity log.

Gemini suggests the category, severity and department from the text (and photo). If Gemini is unavailable, simple keyword rules take over.

## Who benefits
Residents, local departments (WASA, LESCO, waste management, roads, gas, environment) and city administrators.

## How to test it
Needs Node 22+.
```bash
cd app
npm install
npm run dev        # open http://localhost:3000
```
The first start creates a database with made-up sample data. Optional: copy `.env.example` to `.env.local` and add a `GEMINI_API_KEY` to get AI suggestions (the app works without it).

Demo logins (password for all: `fixly-test-2026`):

| Role | Email |
|---|---|
| Citizen | ayesha@fixly.test |
| Department (water) | wasa.head@fixly.test |
| Department (gas) | sngpl@fixly.test |
| Admin | admin@fixly.test |

What to try:
1. As the citizen, press "Report an issue", write "Open manhole near the school gate", continue to the check step and submit.
2. Log out, log in as `wasa.head@fixly.test`, open Complaints, open the new complaint, press "Start processing", then "Mark as solved" with a note.
3. Log back in as the citizen, open the complaint and press "Yes, fixed" (or "Still broken").
4. As the admin, open Admin Dashboard, Admin and Access.

Tests: `npm test` (unit tests). End-to-end scripts are in `app/scripts` (see `app/README.md`). WhatsApp and X integrations need the owner's own accounts and were not tested against the real services, so they are not part of the demo.

## Credits
Next.js, React, MapLibre GL with OpenFreeMap tiles, lucide-react icons, zod, sharp, Baileys (WhatsApp), Google Gemini API. All people, complaints and departments in the sample data are made up.
