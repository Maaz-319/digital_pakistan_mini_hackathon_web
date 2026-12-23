# CultureBridge

Offline-first inter-provincial university semester exchange platform across Pakistan (Team Doom).

Runs 100% offline using Node.js (`>= 22.5.0`, built-in `node:sqlite`), Express 5, and vanilla HTML/CSS/JS with full English and Urdu (`RTL`) support.

## Quick Start

```bash
npm install
npm start
```

The app starts at `http://localhost:3000` and automatically applies non-destructive schema migrations and seeds demo data on startup if not already present.

### Scripts

- `npm start` — start the server (`node src/server.js`)
- `npm run seed` — run non-destructive schema migration and seed missing demo data (`node src/db/seed.js`)
- `npm run reset-db` — reset and re-seed the database (`node src/db/seed.js --reset`)

## Key Features

- **Role-based authentication & student sign-up**: Official university email domain validation, session cookies, and separate student/focal dashboards.
- **Bilingual UI (English & Urdu / RTL)**: Instant language toggle persisted per user across all pages, including login, student dashboard, focal dashboard, and full application review.
- **One-time application profile & protected document uploads**:
  - Personal/academic details: full name, CGPA (`0.00–4.00`), Matric/Inter marks & roll numbers, domicile province.
  - Uploads: passport photo, B-form / CNIC, and domicile certificate (JPG/PNG only, max 500 KB each, magic-byte validated).
  - Demo data only: do not upload real documents.
- **Co-curricular activities & culture sharing**:
  - Choose from: `Sports`, `Debating`, `Arts and Crafts`, `Music`, `Drama`, `Literature`, `Volunteering`, `Tech Societies`, and `Other`.
  - Each selected activity requires a short description (max 200 characters).
  - Short answer (max 300 characters): *"What from your culture would you share with your host university?"*
  - **One-time update for existing locked profiles**: Students who submitted a profile before co-curricular fields existed can submit their activities and culture answer once via `PUT /api/student/application-profile/cocurricular` (and CGPA once via `PUT /api/student/application-profile/cgpa` if missing). Subsequent edits return `409 Conflict`.
- **Cross-province course matching & applications**:
  - Matches active, same-semester programs in other provinces meeting the `50%` course match threshold (supporting equivalent course groups such as `CS-201` ↔ `CSC-211`) and optional program minimum CGPA.
  - Includes seeded city guides (hostels, culture, food, festivals) for each university.
- **Two-stage approvals (Host & Home focal persons)**:
  - Host focal persons accept or reject incoming applications to their own university.
  - Home focal persons grant final approval to one host per student; approving one automatically closes that student's other open applications.
- **Full application review page, sorting & filtering (Focal Person)**:
  - Open any application as a dedicated page (`/focal/application/:id`) showing student details, photo, protected documents, CGPA, program minimum CGPA, Matric/Inter marks & roll numbers, co-curricular activities, culture sharing answer, course alignment breakdown, notes, and accept/reject (or home approve/reject) controls.
  - Host queue supports sorting by **Status & newest**, **CGPA (high to low)**, and **Number of activities (high to low)**, plus filtering by activity category.

## Security & Permissions

- **Uploaded documents (`/api/application-profiles/:studentId/files/:kind`)**: Strictly limited to (1) the student themselves, (2) the student's home focal person, or (3) a host focal person of a university the student has applied to. Unauthorized requests receive `401`/`403`.
- **Full application details (`/focal/application/:id` and `/api/focal/applications/:id`)**: Accessible only to the host focal person or home focal person of that specific application.
- **University scoping**: Host and home decision endpoints verify `host_university_id` / `student.university_id` matches the logged-in focal person's university.

## Migrations (No Reset Required)

`initSchema()` in `src/db/connection.js` runs automatically on startup and `npm run seed`. For existing databases it safely:

- Creates `student_activities` table and indexes with `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`.
- Adds `application_profiles.cgpa`, `application_profiles.culture_share`, `application_profiles.cocurricular_submitted_at`, `programs.min_cgpa`, and `universities.email_domain` columns only when missing.
- Backfills missing demo co-curricular data and the extra NED demo applicants without clearing existing rows.

## Demo Accounts

All demo accounts use password: `password123`.

### Demo Students

| Name | Email | University | Province | CGPA | Activities |
| --- | --- | --- | --- | --- | --- |
| Ayesha Khan | `student@pu.edu.pk` | PU | Punjab | `3.20` | Debating, Literature (2) |
| Bilal Ahmed | `student@ned.edu.pk` | NED | Sindh | `3.20` | Tech Societies, Sports (2) |
| Hamza Tariq | `hamza.tariq@uop.edu.pk` | UOP | Khyber Pakhtunkhwa | `3.85` | Sports (1) |
| Sara Baloch | `sara.baloch@uob.edu.pk` | UOB | Balochistan | `2.95` | Music, Arts and Crafts, Volunteering, Tech Societies (4) |

Ayesha Khan, Hamza Tariq, and Sara Baloch all have seeded incoming applications to **NED — BSCS Semester 4 Exchange**, so signing in as `focal@ned.edu.pk` immediately demonstrates sorting by CGPA (`3.85 → 3.20 → 2.95`) and by activity count (`4 → 2 → 1`), as well as activity filtering.

### Demo Focal Persons

- `focal@pu.edu.pk` — University of the Punjab (Punjab)
- `focal@uet.edu.pk` — UET Lahore (Punjab)
- `focal@ned.edu.pk` — NED University (Sindh)
- `focal@uok.edu.pk` — University of Karachi (Sindh)
- `focal@uop.edu.pk` — University of Peshawar (Khyber Pakhtunkhwa)
- `focal@uob.edu.pk` — University of Balochistan (Balochistan)
