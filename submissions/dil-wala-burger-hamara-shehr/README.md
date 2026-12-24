# Hamara Shehr

**Report. Verify. Resolve.**

## Quaid's Principle

**Discipline, duty and public service**

We wrote the principle into the rules of the system:

- **Officers do not judge their own work.** Only a citizen can turn a repair into *Resolved*. After 7 days without an answer it is labelled *Unconfirmed*.
- **Work has a deadline.** 24 hours to 30 days, depending on priority. Overdue work is public.
- **Nobody can quietly erase history.** Every step is linked to the one before it, and each complaint page shows whether the record is unbroken.
- **Citizens have duties too.** You cannot confirm your own report, and an administrator reviews reports flagged as false.

## The Problem

Citizens across Pakistan face everyday civic issues such as garbage accumulation, damaged roads, broken streetlights and drainage problems. Reporting these issues and tracking their resolution can be difficult, while communities often lack visibility into what is happening in their neighbourhoods.

## Our Solution

Hamara Shehr is a citizen-powered civic responsibility platform that allows people to report local problems, verify community reports, track official progress and confirm whether an issue has actually been resolved.

## Who Benefits?

- Citizens and local communities
- Municipal authorities and government departments
- Sanitation and maintenance teams
- Neighbourhood representatives

## Key Features

These are the seven features of our proposal. All of them work in the demo.

1. **Report with photo and pin.** Choose a category, add a photo, let GPS or a pin set the place, and get a tracking ID.
2. **Area and urgency map.** Colours show where problems gather and how serious they are, with search and filters.
3. **Neighbour verification.** Three neighbours confirm a report. Anyone who doubts it can flag it as false.
4. **Priority and deadline.** Severity, impact, verification and age decide the order, and the reasons are shown. Late work is marked for everyone.
5. **Officer dashboard.** The department accepts, assigns a team, posts updates and uploads a photo of the repair.
6. **Citizen confirmation.** Only a citizen can mark a repair *Resolved*, or reject it with new evidence.
7. **Urdu and English.** One button switches the language, with a right-to-left layout for Urdu.

Three things support them: a **public history** that shows if anyone changed it, **offline reports** that are sent when the internet returns, and **live statistics** for each city and department.

The site starts with 119 fictional reports in 12 cities, each marked *Demo record*, so there is something to explore at once. Everything you add joins the same live figures. No government department is connected, and phone numbers are not verified. The full list of limits is in [app/README.md](app/README.md#what-is-simulated-or-limited).

## How to Run the Project

You need [Node.js](https://nodejs.org) 22.13 or newer. No database or API key is needed.

```bash
cd app
npm install
npm run demo
```

Open **http://localhost:4000**.

## How to Test It

Every demo account uses the password `HamaraDemo2026`, and the sign-in page has a one-tap button for each of these:

| Role | Name | Email |
| --- | --- | --- |
| Citizen who reports | Ayesha Nadeem | `citizen@demo.example` |
| Citizens who confirm | Bilal Ahmed, Sana Aslam, Hamza Raza | `citizen2@demo.example`, `citizen3@demo.example`, `citizen4@demo.example` |
| Officer, Lighting | Imtiaz Hussain | `officer.lighting@demo.example` |
| Officer, Sanitation | Naveed Aslam | `officer@demo.example` |
| Administrator | Farhan Qureshi | `admin@demo.example` |

1. Sign in as **Ayesha Nadeem**. Report a broken streetlight under *Street lighting*, with a photo, and allow location access. You get a tracking ID, and the report appears on the Civic Grid.
2. Sign in as **Bilal**, **Sana** and **Hamza** in turn and confirm the report. The priority rises and the deadline starts.
3. Sign in as **Imtiaz Hussain**. Accept the report, assign a team, add an update and submit the repair with a photo.
4. Back as Ayesha, open the notification and choose **Yes, it is fixed**. The report becomes *Resolved*, and the dashboards and Civic Impact page update.
5. Sign in as **Farhan Qureshi** to settle disputes and manage officers and areas.

You can also create your own account with **Get Started**. Made-up emails such as `one@test.example` work, because no email is sent.

More things to try are in [app/README.md](app/README.md#five-minute-walkthrough).

## Credits

Developed by team Dil Wala Burger for the Digital Pakistan Mini Hackathon 2026.

- **City photographs:** Wikimedia Commons, under open licences. They were made smaller and converted to WebP. Every photographer, licence and source is listed in [app/PHOTO-CREDITS.md](app/PHOTO-CREDITS.md).
- **Map and addresses:** map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, address lookup by Nominatim, map display by Leaflet.
- **Icons:** Lucide.
- **Fonts:** Amaranth, Geist and Noto Nastaliq Urdu.
- **Main libraries:** React, React Router, Vite, Tailwind CSS, Recharts, Express and Zod. The full list is in [app/package.json](app/package.json).
- **Sample report photographs:** public domain or CC0, from Wikimedia Commons, listed in the same file. They show the same kind of problem, not the place in the report. The names of demo people are invented.
- **AI tools:** Claude Code, for planning, writing and testing the code.
- **Quotes:** none. We name the Quaid's principle in our own words and do not quote him.
