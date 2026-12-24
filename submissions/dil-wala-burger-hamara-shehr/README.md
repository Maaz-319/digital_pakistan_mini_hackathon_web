# Hamara Shehr

**Report. Verify. Resolve.**

## Quaid's Principle

**Discipline, duty and public service**

We wrote the principle into the rules of the system:

- **Officers do not judge their own work.** Only a citizen can turn a repair into *Resolved*. After 7 days without an answer it is labelled *Unconfirmed*.
- **Work has a deadline.** 24 hours to 30 days, depending on priority. Overdue work is public.
- **Nobody can quietly erase history.** Every step is linked to the one before it, and each complaint page shows whether the record is unbroken.
- **Citizens have duties too.** You cannot confirm your own report, and points come only after others confirm it.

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

- Report a problem with a photo, automatic GPS location and a tracking ID
- Public map and list with search and filters
- Neighbours confirm reports, and three confirmations start a deadline
- Priority score with its reasons shown, and safety hazards first
- Officers accept, assign, update and submit a repair with a photo
- Citizens confirm or reject the repair, and disputes go to an administrator
- Public statistics, department performance and Civic Health Scores
- Reports saved offline and sent when the internet returns
- English and Urdu with right-to-left layout

All starting data is fictional and labelled. No government department is connected, and phone numbers are not verified. The full list of limits is in [app/README.md](app/README.md#what-is-simulated-or-limited).

## How to Run the Project

You need [Node.js](https://nodejs.org) 22.13 or newer. No database or API key is needed.

```bash
cd app
npm install
npm run demo
```

Open **http://localhost:4000**.

## How to Test It

Every demo account uses the password `HamaraDemo2026`.

| Role | Email |
| --- | --- |
| Citizen who reports | `citizen@demo.example` |
| Neighbours | `citizen2@demo.example`, `citizen3@demo.example`, `citizen4@demo.example` |
| Sanitation officer | `officer@demo.example` |
| Administrator | `admin@demo.example` |

1. Sign in as `citizen@demo.example` and report a *Garbage and sanitation* problem. Allow location access. You get a tracking ID.
2. Open the Civic Grid and find the report on the map.
3. In a private window, confirm it as `citizen2`, `citizen3` and `citizen4`. The priority rises and the deadline starts.
4. As `officer@demo.example`, accept it, assign a team, add an update and submit the repair with a photo.
5. Back as the first citizen, open the notification and choose **Yes, it is fixed**. The report becomes *Resolved*, and the dashboards and Civic Impact page update.

More things to try are in [app/README.md](app/README.md#five-minute-walkthrough).

## Credits

Developed by team Dil Wala Burger for the Digital Pakistan Mini Hackathon 2026.

- **City photographs:** Wikimedia Commons, under open licences. They were made smaller and converted to WebP. Every photographer, licence and source is listed in [app/PHOTO-CREDITS.md](app/PHOTO-CREDITS.md).
- **Map and addresses:** map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, address lookup by Nominatim, map display by Leaflet.
- **Icons:** Lucide.
- **Fonts:** Amaranth, Geist and Noto Nastaliq Urdu.
- **Main libraries:** React, React Router, Vite, Tailwind CSS, Recharts, Express and Zod. The full list is in [app/package.json](app/package.json).
- **Demo complaint pictures:** drawn for this project.
- **AI tools:** Claude Code, for planning, writing and testing the code.
- **Quotes:** none. We name the Quaid's principle in our own words and do not quote him.
