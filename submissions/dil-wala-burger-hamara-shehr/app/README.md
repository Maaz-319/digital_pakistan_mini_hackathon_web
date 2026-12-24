# Hamara Shehr

**Report. Verify. Resolve.**

A public record of civic problems in your city. Citizens report a problem with a photo and GPS location, neighbours confirm it, the responsible department repairs it, and a citizen, not the department, decides whether it is really fixed.

Prototype for the Digital Pakistan Mini Hackathon 2026, Problem 6. It is an independent student project. It is not connected to any government body, and all sample data is fictional.

- [Run it](#run-it)
- [Five-minute walkthrough](#five-minute-walkthrough)
- [What Quaid's principle changed](#what-quaids-principle-changed)
- [Features](#features)
- [Test it](#test-it)
- [What is simulated or limited](#what-is-simulated-or-limited)
- [How it works](#how-it-works)

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer. There is no database to install and no API key to create.

```bash
cd app
npm install
npm run demo
```

Open **http://localhost:4000**. The first start creates the database and 119 fictional complaints: 35 in Lahore and 84 across eleven other cities.

If you ran an earlier version, your existing demo database is kept. The next start adds the reports for the other cities once.

Map pictures, street addresses and the Amaranth heading font need an internet connection. Without one, headings use the bundled interface font and everything else works.

| Command | What it does |
| --- | --- |
| `npm run demo` | Builds the site and serves it with the API on port 4000 |
| `npm run dev` | Development mode with live reload at http://localhost:5173 |
| `npm run seed` | Deletes the local database and uploads, then recreates the demo data. Stop the server first |
| `npm test` | Rule, complaint-lifecycle and security tests, on a temporary database |
| `npm run typecheck` | TypeScript check |

### Demo accounts

Every demo account uses the password `HamaraDemo2026`. The sign-in page has one-tap buttons for the first four citizens, the Sanitation officer and the administrator. These accounts exist only in the demo data.

| Role | Email |
| --- | --- |
| Citizen (reporter) | `citizen@demo.example` |
| Citizens (neighbours) | `citizen2@demo.example`, `citizen3@demo.example`, `citizen4@demo.example` |
| Officer, Sanitation | `officer@demo.example` |
| Officers, other departments | `officer.roads@`, `officer.lighting@`, `officer.sewerage@`, `officer.water@`, `officer.property@` (all `demo.example`) |
| Administrator | `admin@demo.example` |

## Five-minute walkthrough

Use a normal window for the citizen and a private window for the others.

1. **Report.** Sign in as `citizen@demo.example` and choose **Report an Issue**. Choose *Garbage and sanitation*, write a title and description, and add a photo. Allow location access: the coordinates, accuracy and address fill in by themselves. Choose how serious it is, check the summary and submit. You get a tracking ID such as `HS-1120`.
2. **Find it.** Choose **See it on the map**. The report is on the Civic Grid with its photo, location and status.
3. **Verify.** In the private window, sign in as `citizen2@demo.example`, open the same report and choose **Yes, I confirm it**. The count moves to 1/3. The reporter cannot confirm their own report.
4. **Watch the priority.** The score rises, and the page shows the points from each factor. Confirm as `citizen3` and `citizen4` too, and the report becomes *Community verified* and gets a deadline.
5. **Do the work.** Sign in as `officer@demo.example`. Open the report, then **Accept**, **Assign team** and **Add update**.
6. **Submit the repair.** Choose **Submit repair**. It is refused without a photo. With one, the report becomes *Awaiting confirmation*. The officer has no button to close it.
7. **Confirm.** Go back to the first citizen. A notification asks them to check the repair. **Yes, it is fixed** closes it as *Resolved*.
8. **See the effect.** The dashboards, contribution points, city page and Civic Impact page all update.
9. **Explore the heatmap.** On the Civic Grid, switch between **Density**, **Reports**, **Combined** and **List**, filter by category or period, and select any warm area to see its totals, average repair time and Civic Health Score. Turn on **Weigh by urgency** to let serious reports count for more.

Also worth trying:

- **Say "Not fixed" instead.** One rejection sends the case to the administrator's Disputes page. A second one reopens it automatically.
- **Go offline before submitting.** The report is saved on the device and sent when the connection returns.
- **Switch to Urdu** with the button in the top bar. The layout turns right to left.
- **Write "open manhole" or "electric wire"** in a report. It is treated as a safety hazard and shows Rescue 1122 guidance.

## What Quaid's principle changed

Our principle is **discipline, duty and public service**. We wrote it into the rules of the system, for officials and citizens alike.

| Duty | Rule in the software |
| --- | --- |
| Officers do not judge their own work | Only a citizen can turn a repair into *Resolved*. After 7 days without an answer it is labelled *Unconfirmed*, and never counted as confirmed |
| Work has a deadline | Critical 24 hours, High 3 days, Normal 7 days, Low 30 days. Overdue work is public |
| Nobody can quietly erase history | Each step stores a fingerprint of the step before it. The database refuses edits and deletions, and every complaint page shows whether its chain is unbroken |
| Citizens report honestly | You cannot confirm your own report, and points come only after other people confirm it |

## Features

All of these work in this version.

**Citizens**
- Six-step report: category, details, photos, location, seriousness and a final check. It has automatic GPS, accuracy in metres and address lookup. If GPS fails, you can retry or place the pin by hand, and the report is then marked "Set by hand"
- Photos made smaller on the phone before upload, to save mobile data
- Offline saving with automatic sending later, without creating duplicates
- If the address was not ready when a report was sent, the server looks it up afterwards
- Warning when a similar report exists within 30 metres
- Dashboard, report history, notifications, contribution points and account settings
- English and Urdu, including seven guides in the Awareness Centre

**Everyone, without an account**
- Civic Grid: a density map with contour lines, grouped pins, both together, or a sortable list. Filter by city, area, category, status, priority and period. Reports can be weighed by urgency, neighbourhood circles can be outlined, and selecting an area shows its own figures
- A short tutorial for each role. It opens after the first sign-in, can be skipped, and stays in the menu
- A page for each of 12 cities, with its own map, trends, neighbourhoods, health score and landmark photos
- Full public history of every complaint
- Civic Impact: daily, weekly or monthly trends, categories, priorities, repair times against deadlines, departments, verification and Civic Health Scores. Every chart also opens as a table

**Officers**
- Queue for their own department, sorted by priority, with safety hazards first
- Accept, reject with a public reason, assign a team, post updates, change a deadline with a reason, submit a repair

**Administrators**
- Decide disputed repairs, false-report flags and possible duplicates
- Manage users, officers, departments, field teams, categories and areas. Suspending an account, retiring a team or hiding a category asks for confirmation first
- Search the audit log and see the rules and settings in use. The System page is read-only

## Test it

```bash
npm run typecheck
npm test
npm run build
```

`npm test` starts the real API on a temporary database, so it never touches your own data. It also attacks the API with forged sessions, wrong roles, SQL and HTML text, fake photos and password guessing. It covers the priority and health formulas, the full complaint lifecycle, disputes and reopening, the 7-day rule, safety hazards, duplicates, false-report flags, upload checks, roles, and the locked history.

To check the interface by hand, follow the [walkthrough](#five-minute-walkthrough). To see the location fallback, block location access for the site and open **Report an Issue**.

## What is simulated or limited

- **Demo data.** The 119 starting complaints, their people and their timings are fictional and marked *Demo record*. Their pictures are illustrations. Statistics are calculated live from the database, so at first they describe only this demo data.
- **Government.** No department receives these reports. Department and field-team names are examples.
- **Identity.** One confirmation per account is enforced. Phone numbers and emails are not verified, so one person could open several accounts. New accounts are limited to 15 an hour from one connection, which slows this down but does not prevent it. A real launch needs SMS verification.
- **Location.** The server cannot prove that a phone's GPS reading is genuine.
- **Heatmap.** It shows where reports are, not where problems are. A place without reports may only have fewer users. Colours follow fixed counts, so a quiet city stays pale. How far apart reports can be and still count as close depends on the zoom level.
- **City scores.** A city needs 10 active users for a score, so several cities show *Insufficient Data*.
- **Areas.** Each area is a circle, not an official boundary. Each uses a placeholder of 50,000 residents, labelled as such in the app. An administrator can enter real figures.
- **Priority.** Seriousness and the number of people affected are chosen by the reporter. Hazards are found by category options and keywords, so some will be missed.
- **GPS needs a secure page.** Browsers allow it on `localhost` or HTTPS only. Opening the site from a phone through `http://192.168…` will not give a location.
- **Offline.** An open page can save a report without internet. The site itself does not load without internet.
- **Demo accounts.** Their password is public, also for the administrator. They work only while `DEMO_MODE` is on. Set `DEMO_MODE=false`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` before real people use the site.
- **Photo privacy.** Location data hidden inside photos is removed in the browser. The server does not remove it again if someone bypasses the website.
- **Notifications** appear inside the app only. There is no SMS, email or push.
- **Staff pages** are in English only. Text written by users is not translated.
- **Emergencies.** This is not an emergency service. Call Rescue 1122.

## How it works

| Part | Technology |
| --- | --- |
| Website | React 19, TypeScript, Vite, Tailwind CSS 4, React Router |
| Map and charts | Leaflet with OpenStreetMap, Recharts |
| API | Node.js, Express 5, TypeScript, Zod validation |
| Database | SQLite, built into Node.js |

```text
app/
  client/    website: pages, components, translations
  server/    API, database, complaint rules, tests
  shared/    rules used by both: priority, deadlines, health score
  scripts/   development and demo-reset helpers
  data/      database and uploads, created on first start, not committed
```

**Priority (0 to 100)** = 40% seriousness + 30% people affected + 20% community confirmations + 10% age. Safety hazards become Critical whatever the score.

**Civic Health Score** starts at 100 and loses up to 30 points for unresolved complaints per 1,000 residents, 25 for average seriousness, and 15 each for residents affected, unresolved share and age of open complaints. Areas with fewer than 10 active users show *Insufficient Data*.

**Security.** Passwords are hashed with bcrypt. Sessions use HTTP-only cookies. Every role check happens on the server, and officers can only act on their own department's complaints. Uploads are checked by their real file content and limited to 3 images of 5 MB. Sign-in and submissions are rate-limited.

### Settings

No settings are needed to run it locally. To change something, copy `.env.example` to `.env`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Server port |
| `JWT_SECRET` | created on first start | Signs sessions. At least 32 characters |
| `COOKIE_SECURE` | `false` | Set to `true` behind HTTPS |
| `TRUST_PROXY` | `0` | Number of reverse proxies in front of the app |
| `DEMO_MODE` | `true` | Creates demo data and shows demo sign-in buttons |
| `DATA_DIR` | `data` | Database and uploads folder |
| `GEOCODER_URL`, `GEOCODER_USER_AGENT` | OpenStreetMap Nominatim | Address lookup |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | empty | First administrator when `DEMO_MODE=false` |

### Putting it online

It needs a host that runs Node.js and keeps files on disk, because the database and photos are stored there. Static hosting alone will not work. Run `npm install`, `npm run build` and `npm start`, and set `COOKIE_SECURE=true`, `TRUST_PROXY=1` and your own `JWT_SECRET`.

## Colours

The site opens in a light theme. The sun and moon button in the header, or **Appearance** in Settings, switches to a dark one, and the choice stays on the device.

Three brand colours carry both themes: Ink Black `#0C1618`, Pine Teal `#004643` and Cornsilk `#FAF4D3`. A separate set shows the condition of a report, always with an icon and a word beside it:

| Colour | Meaning |
|---|---|
| Green | Verified, resolved, healthy |
| Blue | Accepted, assigned, in progress |
| Amber | Waiting, under review, medium priority |
| Orange | High priority |
| Red | Critical, overdue, rejected, reopened |
| Grey | Closed without confirmation, inactive |

The tokens are in `client/src/styles/index.css`, and `client/src/lib/conditions.ts` maps every status, priority and score band to one of them. The heatmap uses its own sand-to-maroon scale, so density is never confused with status.

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Addresses by Nominatim. Icons by Lucide. Fonts: Amaranth (from Google Fonts), Geist and Noto Nastaliq Urdu. City photographs are from Wikimedia Commons under open licences. Each photographer, licence and source is listed in [PHOTO-CREDITS.md](PHOTO-CREDITS.md). The demo complaint pictures were drawn for this project. Built with help from Claude Code.
