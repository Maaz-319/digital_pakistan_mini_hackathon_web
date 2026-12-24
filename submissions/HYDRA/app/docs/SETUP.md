# Setup and deployment

## 1. Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 20 or newer | Tested with Node 26 |
| PostgreSQL | 14 or newer | Tested with PostgreSQL 16.16 |
| npm | bundled with Node | |

No frontend build step is required. The browser loads `public/` directly.

## 2. Create the database

```sql
CREATE ROLE hisaabhub LOGIN PASSWORD 'choose-a-strong-password';
CREATE DATABASE hisaabhub OWNER hisaabhub;
```

For the test suite also create:

```sql
CREATE DATABASE hisaabhub_test OWNER hisaabhub;
```

## 3. Environment

```bash
cp .env.example .env
```

Minimum configuration:

```ini
NODE_ENV=development
PORT=3000
APP_ORIGIN=http://localhost:3000
DATABASE_URL=postgres://hisaabhub:choose-a-strong-password@localhost:5432/hisaabhub
SESSION_TTL_DAYS=30
RESEARCH_WORKER_ENABLED=true
RESEARCH_USER_AGENT=HisaabHub/1.0 (contact: you@example.com)
APP_TIMEZONE=Asia/Karachi
```

In production over HTTPS also set:

```ini
NODE_ENV=production
APP_ORIGIN=https://your-domain.example
COOKIE_SECURE=true
TRUST_PROXY=true        # only behind a trusted reverse proxy
```

Optional integrations:

```ini
SEARCH_PROVIDER=brave
SEARCH_API_KEY=...
# SEARCH_API_ENDPOINT=https://api.search.brave.com/res/v1/web/search
```

Never commit `.env`. API keys are read by the server only.

## 4. Install and initialize

```bash
npm install
npm run db:migrate       # schema only; business tables stay empty
npm run db:seed-config   # research topic categories (configuration)
npm run geo:import       # provinces/districts/tehsils from the bundled snapshot
```

`npm run db:status` shows applied and pending migrations.

### Geography updates

```bash
npm run geo:import -- --file path/to/newer-dataset.json
```

The importer upserts and never deletes geography. See `data/geography/SOURCE.md`
for the bundled dataset's provenance and licence.

## 5. Create the administrator

```bash
npm run admin:create -- --email admin@example.com --password "A-strong-password1" --name "Administrator"
```

Or provide `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` in `.env` for the script.
`--promote` grants admin to an existing account; it is never automatic.

## 6. Run

Development:

```bash
npm run dev
```

Production:

```bash
NODE_ENV=production npm start
```

The process starts:

- the Express API and static frontend,
- the research scheduler (unless `RESEARCH_WORKER_ENABLED=false`).

Open `http://localhost:3000`.

### Running the research worker separately

For larger deployments, disable the in-process worker and run the worker as its own
service:

```bash
# API process
RESEARCH_WORKER_ENABLED=false npm start

# Worker process (as a separate service)
npm run worker
```

Both processes may run at once: a PostgreSQL advisory lock guarantees only one
research cycle executes at a time. Only one worker is needed in normal operation.

### Process supervision

Use systemd, Windows Service, Docker Compose or your platform's process manager.
Example systemd unit:

```ini
[Unit]
Description=HisaabHub
After=network.target postgresql.service

[Service]
Type=simple
User=hisaabhub
WorkingDirectory=/opt/hisaabhub
EnvironmentFile=/opt/hisaabhub/.env
ExecStart=/usr/bin/node server/index.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

### Reverse proxy (HTTPS)

Terminate TLS at nginx/Caddy and forward to `127.0.0.1:3000`.
Set `TRUST_PROXY=true`, `APP_ORIGIN=https://...`, `COOKIE_SECURE=true`.
The app sets its own security headers; avoid proxy header conflicts.

## 7. Configure research sources

1. Sign in as administrator.
2. Open **System Status**.
3. Add sources with **Add source** (type, purpose, URL, parser config, optional credential variable).
4. Set the schedule interval or click **Run now**.
5. Verify collected mandi prices in **Mandi prices awaiting review** before they appear in Mandi Rates.

Source configuration formats are documented in [DATA_COLLECTION.md](DATA_COLLECTION.md).

## 8. Backups

```bash
pg_dump --format=custom --file=hisaabhub.dump hisaabhub
pg_restore --dbname=hisaabhub hisaabhub.dump
```

Back up the database regularly; uploaded files are not used by HisaabHub.

## 9. Health check

`GET /api/health` returns:

- `200` with `status: "ok"` when PostgreSQL is reachable and the schema is migrated,
- `200` with `status: "degraded"` when the database is reachable but migrations are missing,
- `503` with `status: "unavailable"` when PostgreSQL is unreachable.

Use it for load balancers and monitoring.

## 10. Troubleshooting

| Symptom | Fix |
|---|---|
| `Could not connect to PostgreSQL` | Check `DATABASE_URL`, the database service, firewall and password. |
| `database "..." does not exist` | Create it (section 2) or fix the name in `.env`. |
| `password authentication failed` | Check the role password; URL-encode special characters. |
| `permission denied to create database` | Create the database as a superuser and set its owner. |
| Login succeeds but data views are empty | Expected on a fresh install: there are no records yet. |
| Source shows `Missing` credentials | Set the named environment variable and restart the server. |
| Research job `partial`/`failed` | Open the job record: source errors are stored per source. |
| Mandi page empty despite a job | Prices stay pending until an administrator verifies them. |
| Cookies not sent in production | Use HTTPS, set `APP_ORIGIN` exactly, `COOKIE_SECURE=true`, `TRUST_PROXY=true`. |

## 11. Tests

```bash
# Point DATABASE_URL at hisaabhub_test (or set TEST_DATABASE_URL) and initialize it once
npm run db:migrate
npm run db:seed-config
npm run geo:import
npm test
```

The harness refuses to run against a database whose name does not end in `_test`.
