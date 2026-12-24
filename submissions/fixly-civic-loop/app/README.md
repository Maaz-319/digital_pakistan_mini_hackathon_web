# Fixly

Civic complaint platform for Lahore. A complaint closes only when the person who reported it confirms the repair.
Next.js 16 (App Router) + TypeScript, SQLite (built-in `node:sqlite`), cookie sessions, a rules engine (`lib/rules.ts`, see `docs/SPEC.md`).
All people, complaints and departments are made-up sample data.

## Run it
```bash
npm install
npm run dev                  # http://localhost:3000, creates ./data/fixly.db with sample data on first start
npm run build && npm start   # production
```
Needs Node 22+. Copy `.env.example` to `.env.local` and fill what you want (all optional): `GEMINI_API_KEY` for AI suggestions, `X_CLIENT_ID` / `X_CLIENT_SECRET` for posting to X, `SMTP_URL` for real email.
Reset the data: stop the server, delete `./data`, start again.

## Sample accounts (password `fixly-test-2026`)
| Role | Email |
|---|---|
| Admin | admin@fixly.test |
| Citizens | ayesha@, bilal@, sana@, hamza@, noor@, imran@ `fixly.test` |
| Departments (one account each) | wasa.head@, lesco.head@, sngpl@ `fixly.test` (and the others listed on the Access page) |

## Roles
- **Citizen**: Dashboard, Nearby map, My complaints, report (1-3 photos, AI suggestion, duplicate check), upvote, confirm or reopen a repair, alerts, profile.
- **Department** (one account per department): Dashboard with live stats, Complaints (Active / Resolved), and a work page per complaint: start processing, mark solved (note, optional after-photo), reject, send to another department.
- **Admin**: Admin Dashboard, everything a citizen can do, Admin page (reviews, X posts, unanswered repairs, activity log), Access page (find an account by email, make admin or department, edit department descriptions, remove access or an account). Admin settings (WhatsApp sender, X account, limits and timers) are on the admin Profile.

## Integrations
- **Gemini**: category and severity suggestion. Falls back to keyword rules if the key is missing or the API fails.
- **X**: admin connects an account with OAuth 2.0 (callback `http://localhost:3000/api/admin/x/callback`), approved drafts can be posted.
- **WhatsApp**: admin links a sender number by QR (Profile page); citizens with a verified number get alerts. Without a link, messages are not sent.
- **Email**: set `SMTP_URL`; without it mail is written to `data/outbox/`.

## Tests
```bash
npm test                                   # unit tests (rules, photo cleaning, S3 signing)
npm run build && FIXLY_DATA_DIR=/tmp/fx FIXLY_WHATSAPP_OUTBOX=1 npx next start -p 3114 &
npm run smoke -- http://localhost:3114     # end-to-end checks on a throwaway database
FIXLY_DATA_DIR=/tmp/fx node scripts/smoke2.mjs http://localhost:3114   # accounts, email
FIXLY_DATA_DIR=/tmp/fx node scripts/smoke3.mjs http://localhost:3114   # profile, security, WhatsApp
node scripts/smoke4.mjs http://localhost:3114                          # access page, departments, admin, Gemini
```

## Privacy and rules
State machine, severity score, 5 complaints a day, one upvote each (not on your own), 72-hour timers are enforced on the server only. Public API never returns reporter details, coordinates are rounded to about 50 m, photos are re-encoded (no EXIF/GPS) and private.

## Not covered
Real SMTP and S3 are untested against live services. The database is SQLite, not Postgres, so there is no row level security.
