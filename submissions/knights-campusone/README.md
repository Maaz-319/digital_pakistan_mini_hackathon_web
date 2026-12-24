# CampusOne · Report & Resolve

**Team knights · Problem 6 · Discipline and civic responsibility**

## Quaid's principle

Discipline, duty and public service → students lose track of reported faults → CampusOne gives each fault a shared record and lets affected students verify the repair.

Duty determines who can close a case. Staff record the repair. A student who reported or joined the case must confirm it.

## The problem

When a projector fails in Room 12, several classes report it in separate chats. The next class has no way to check whether it works.

## Our solution

A report includes a room, fault and optional photo. Other students can join it. The office assigns a technician and sets a target. A failed repair can be reopened with a reason. Reporting and verification controls are available in Urdu.

## Who benefits

Students can follow a repair. Facilities teams share a work list. Administrators can spot overdue and reopened cases.

## How to test it

Start Docker Desktop with Linux containers and Compose v2. In [app](app) run `START_WINDOWS.bat` on Windows. On macOS or Linux run `python3 configure.py` once, then `docker compose up -d --build --wait`. Allow internet access for the first build.

On a fresh local Mailpit installation, run `docker compose exec app python -m api.demo` in that folder before registering anyone. Keep the terminal open for the four randomly generated logins. Existing installations can use their own accounts.

Open [CampusOne](http://127.0.0.1:8000). Sign out between roles or use separate browser profiles. Open **Report & Resolve** and refresh after each handoff.

1. As **Student**, choose **Report an issue**, keep Room 12 and Projector, enter “Projector in Room 12 has no signal” and submit.
2. As **Neighbour**, enter the same report. Choose **View existing case** and **Join existing report**. Both students now follow one case.
3. As **Office**, open the case, select Demo Repairs and choose **Assign**. Try setting a repair target.
4. As **Repairs**, select **Start work**, reopen the record, enter a repair note and choose **Request student verification**.
5. As **Student**, enter “Still no signal” and **Reopen case**. Repeat step 4, then **Confirm fix** and **Download case history**. Check that the failed attempt is still recorded. As Office, try **Administration → Overview → Export CSV**.

For a presentation with all eight roles, see the [presentation walkthrough](app/README.md#present-the-project).

Stop with `docker compose stop`. See [setup and other features](app/README.md).

## Credits

Next.js, React, TypeScript, FastAPI, PostgreSQL, Psycopg, Argon2, Mailpit, Docker Compose, Lucide and qrcode.react. See the [university directory sources](app/docs/Operator.md) and [photo credits](app/public/campuses/credits.html). ChatGPT and Codex assisted with development and testing. The principle follows the [organizers’ Problem 6 brief](../../problem-statement.pdf).
