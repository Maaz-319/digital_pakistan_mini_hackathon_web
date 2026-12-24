# Server operator reference

## Storage and access

Compose runs PostgreSQL 17, database `campus`, user `campus`, volume `records`. Only use these commands from the active project folder. The database container does not publish a host port.

```powershell
docker compose ps
docker compose exec db psql -U campus -d campus -c "\dt"
docker compose exec db psql -U campus -d campus -c "SELECT current_database(), count(*) AS accounts FROM members;"
```

Members, email addresses, login sessions and private application plans are separate tables. Each university has a row in campus_data with its own versioned service data. Media is in campus_media. Only authorized campus admins get role counts and activity totals. Backups are private and include all tenants. The upgrade stores a custom dump in the old folder and checks its table of contents. Test a restore into an empty, isolated database before relying on any archive for recovery.

For a new judge installation, the optional local demo command creates a fictional admin. For a regular installation, the first admin for each campus must register and verify as an applicant on that campus. A trusted server operator can grant that user admin access. Substitute their verified login address below.

```powershell
docker compose exec app python -m api.admin admin@personal.test
```

## University profiles and email

The snapshot in api/directory.json uses the [HEC directory](https://www.hec.gov.pk/english/universities/Pages/recognised.aspx) and linked institutional records. It excludes an entry explicitly marked suspended and adds PUCIT as a distinct workspace under the University of the Punjab. Website fields are directory links, including a Sindh government profile for SIPM&R. These links and city labels can change. The code field is an internal key. Keep it stable across updates. The proof field links to public examples of student mail domains. Some domains may be shared by staff or alumni. Mailbox access alone does not establish current enrolment.

The Mailpit demo accepts published examples where available and per-campus fictional test addresses. Use fake data only. Student examples include demo@pucit.edu.pk or demo@student.uet.edu.pk. No email goes out. The demo does not confer institutional approval.

## Real email on Windows

1. Use a private computer and an authorized sender account. Open **START_EMAIL_WINDOWS.bat**. The wizard asks for the Gmail or Google Workspace sender and a [Google app password](https://support.google.com/accounts/answer/185833). Use a dedicated app password. Never use your normal password or post credentials in chat. If PowerShell blocks the downloaded script, follow your machine’s policy. A manual setup is described below.
2. The launcher builds an independent Compose project named `campusone-email` with volume `campusone-email_mail_records`. It checks the SMTP connection and authentication without sending a message. Open [the email installation](http://127.0.0.1:8010). Select **Applicant**, choose the university and register your own email. Use the code delivered to your inbox. A successful connection alone cannot confirm delivery.
3. A trusted operator must verify the campus office’s identity independently. To make a verified applicant the first administrator for that campus, replace the example address and run the following from this app folder.

```powershell
docker compose -p campusone-email --env-file .env.smtp -f compose.smtp.yaml exec app python -m api.admin "office@example.org"
```

4. Sign in again as the administrator. Ask a different account to choose **Student** and verify its university mailbox. In **Administration → Accounts → Workspace requests** confirm enrolment independently before approving. The student must sign in again after approval. Review each campus separately.
5. To stop the email installation use the command below. Rerun the launcher to restart. If sender authentication fails, correct only the sender fields in the existing private file and rerun. Retain DB_PASSWORD and APP_SECRET.

```powershell
docker compose -p campusone-email --env-file .env.smtp -f compose.smtp.yaml stop
```

**Manual setup.** If the wizard cannot run or the provider does not support Google app passwords, privately create `.env.smtp` alongside compose.smtp.yaml using one KEY=value per line. Set APP_ORIGIN=http://127.0.0.1:8010, MAIL_MODE=smtp, UNIVERSITY_DOMAINS= (empty), SMTP_HOST, SMTP_PORT, SMTP_SECURITY (starttls or ssl), SMTP_FROM, SMTP_USER and SMTP_PASSWORD using provider-approved settings. Set independent DB_PASSWORD and APP_SECRET values, each generated with a password manager using 64 random hexadecimal characters. Rerun the launcher. Keep the file private. It contains readable credentials and must never be added to a ZIP or Git. Use a separate hosting configuration with HTTPS before any public deployment.

### Directory and membership

All 286 profiles are selectable. The directory includes nine public examples of student email formats. Website addresses are routing hints only. A matching unique institutional domain or subdomain can qualify for a manual enrolment review after a mailbox code. Shared, ambiguous or unrelated domains require operator review. Use Applicant until the institution confirms the correct domain. Personal Gmail accounts can be used by applicants. A Google-hosted university mailbox uses the university’s own address.

Automatic student access after a mailbox code is disabled by default for real delivery. Enable it only for exact domains restricted to eligible students, after written campus approval. For PUCIT use comma-separated UNIVERSITY_DOMAINS in the private email configuration and restart the email launcher. For another listed university replace CODE and APPROVED_STUDENT_DOMAIN below with the directory code and authorized student domain. Never allow a public provider domain. Keep staff, alumni or shared mailbox domains on manual review.

```powershell
docker compose -p campusone-email --env-file .env.smtp -f compose.smtp.yaml exec app python -m api.domain CODE APPROVED_STUDENT_DOMAIN
```

## Development

FastAPI serves the compiled Next.js interface. Run `npm ci`, `npm run check`, `npm test` and `npm run build` to rebuild. Use a disposable PostgreSQL TEST_DATABASE_URL, install requirements-test.txt and run `python -m unittest api.test_app`. The tests create temporary schemas and use a local SMTP capture server. Production rollout still needs load, access, backup recovery and privacy review.

## Step 10.2 and recovery

The upgrade reads the running Step 9, 10 or 10.1 Compose project and PostgreSQL 17 volume from the database container. It checks the container ID and the external volume mapping. HumRaah keeps listener profiles, requests, chat messages and support blocks in separate tables. The migration also supports access_requests and a workspace_role field to sessions. Legacy records receive defaults as needed. The settings in the new .env preserve the original database mapping. Never post this file or the backup online.

The launcher stores `before_step10_2_*.dump` in the Step 9, 10 or 10.1 folder. It uses `pg_restore -l` to read the archive catalog and SHA-256 to check the copy. Verify a full restore on a separate disposable database before relying on the backup.

If the launcher stops before copying the settings, use the working Step 9, 10 or 10.1 folder for diagnostics. Otherwise open PowerShell in the new project folder.

```powershell
docker compose ps -a
docker compose logs --tail 60 app db
docker inspect --format '{{range .Mounts}}{{.Name}} {{.Destination}}{{println}}{{end}}' (docker compose ps -q db)
```

Check the volume mounted at `/var/lib/postgresql/data`. If it differs from the working installation, stop and keep both folders intact. Never use `down -v` for recovery.

If only the frontend fails, check connectivity and rebuild. To switch back to Step 9, 10 or 10.1 after the app was replaced, pause writes, stop the development web service if active, then return to the original Step 9, 10 or 10.1 folder. Confirm the same database is running. Run `docker compose up -d --build --no-deps --wait app` there. This switches the application code only. Any data changes remain. Avoid editing new service data through the older app.

## Social data

`feed_posts` stores text, audience, topic and project status. `feed_activity` stores comments, reactions, saves and expressions of interest. The feed targets students, seniors and alumni on the same campus. Connections-only posts use current membership in the author's network. Discovery controls campus-wide posts. Turning discovery on again can restore visibility. Comments show the commenter's name to readers even if their profile is hidden. Reactions identify the actor to the author. Bookmarks are private. Feed alerts show the last 30 activities on your own posts and can be marked read together. Removing a post also removes its related activity. Blocking hides social interactions in both directions. Refresh after changing visibility or connections.

Profiles, requests, blocks and conversations use `student_profiles`, `connections`, `network_blocks` and `direct_messages`. Discovery is off by default. Students, senior mentors and alumni can see other opted-in profiles at their own institution and profiles with pending or accepted connections. Sending a request shares your profile with the recipient. Blocking or removing a connection deletes the thread for both members. Backups may retain older data. Messages are stored as text in PostgreSQL. Open threads receive WebSocket refresh signals in the single-worker demo. Message content comes from authenticated API requests. A five-second poll covers unavailable sockets and separate workers. Search covers messages loaded in that thread. Photos and licence records are in `public/campuses`. Admin banners take priority over the default campus art.
