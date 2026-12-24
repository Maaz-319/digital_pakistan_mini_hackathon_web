# Deployment on a VPS

The application runs on our own VPS in Docker, behind Caddy. The database and sign-in stay on hosted Supabase. The project lives in a folder on the laptop, with local Git and no GitHub repository. Human steps are in [MANUAL_SETUP_GUIDE.md](MANUAL_SETUP_GUIDE.md).

## 1. How it fits together

```mermaid
flowchart LR
  L["Laptop<br/>Claude Code, local Git"] -- "npm run release (SSH)" --> V
  subgraph V["VPS, Ubuntu 24.04 LTS"]
    C["Caddy<br/>HTTPS on 80 and 443"] --> P["production<br/>Next.js container"]
    C --> S["staging<br/>Next.js container"]
  end
  B["Browser"] --> C
  P --> SP["Supabase harvestlink-prod"]
  S --> SD["Supabase harvestlink-dev"]
  B -. "notifications" .-> SP
```

| Environment | Address | Supabase project | Data |
|---|---|---|---|
| Local | `http://localhost:3000` | `harvestlink-dev`, or local Supabase with Docker | Sample |
| Staging | `https://staging.<domain>` | `harvestlink-dev` | Sample |
| Production | `https://<domain>` | `harvestlink-prod` | Sample for the demonstration |

Supabase's Free plan allows two active projects, which is exactly this layout.

**Why Supabase is not on the VPS too.** Self-hosting it means running and patching about a dozen extra services, backups included. Hosted Supabase does that for us, and the application only needs its URL and publishable key. The one cost is a network trip between the VPS and Supabase, so both must be in the same region.

## 2. The server

| Item | Choice |
|---|---|
| Size | At least 2 vCPU, 4 GB memory, 40 GB disk. Builds run here and need most of the memory; running the application needs little. This is an estimate, check it with the first build |
| Region | **Mumbai**, next to Supabase `ap-south-1`. If the provider has no Mumbai, use Singapore for both. A Supabase region cannot be changed later |
| System | Ubuntu 24.04 LTS, 64-bit |
| Open ports | 22 (SSH), 80 and 443 only |
| Login | SSH key only, user `deploy`, no root login. Members of the `docker` group effectively have root rights, so protect that key |

Next.js recommends a reverse proxy in front of its server. Caddy is chosen because it obtains and renews HTTPS certificates by itself and streams pages without extra settings.

**Firewall trap:** ports published by Docker bypass `ufw`. Only Caddy publishes ports. Never add `ports:` to the application services.

## 3. Environment variables

| Name | Laptop `.env.local` | VPS `/opt/harvestlink/.env` | Public? |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | dev project | set per environment as `STAGING_SUPABASE_URL`, `PRODUCTION_SUPABASE_URL` | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | dev project | `STAGING_SUPABASE_PUBLISHABLE_KEY`, `PRODUCTION_SUPABASE_PUBLISHABLE_KEY` | Yes |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | derived from the domain | Yes |
| `DEPLOYMENT_VERSION` | – | set by the script, the Git commit | Yes |
| `SUPABASE_SECRET_KEY`, `DEMO_USER_PASSWORD`, `SEED_CONFIRM` | seed only | **never** | **No** |

`NEXT_PUBLIC_` values are written into the browser code **during the build**. Changing one needs a new build, and staging and production are therefore separate images. `src/lib/env.ts` stops a release build (one with `DEPLOYMENT_VERSION`) when one is missing. From Phase 2, when the application starts using Supabase, it stops every build.

## 4. Files to create in Phase 0

These were tried together on 23 December 2026 with a throwaway Next.js 16.5.3 page: build, HTTPS (local certificate), streaming, a Server Action, a refused cross-site action, a failed release that restored itself, and a manual rollback. They have not run on a real VPS, with a real domain, or over a real SSH connection.

`next.config.ts` needs `output: "standalone"` and `deploymentId: process.env.DEPLOYMENT_VERSION`. The second makes open browser tabs reload cleanly after a release.

### `.gitattributes`

Without this, Windows line endings would break the scripts on Linux. The PDF line stops Git from treating the proposal as text and corrupting it.

```text
* text=auto eol=lf
*.pdf binary
```

### `.dockerignore`

```text
.git
.next
node_modules
.env*
tests
docs
deploy
```

### `Dockerfile`

```dockerfile
FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_SITE_URL
ARG DEPLOYMENT_VERSION
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    DEPLOYMENT_VERSION=$DEPLOYMENT_VERSION
RUN npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
```

### `deploy/compose.yaml`

```yaml
name: harvestlink

x-app: &app
  restart: unless-stopped
  init: true
  stop_grace_period: 30s
  security_opt: ["no-new-privileges:true"]
  logging: &logging
    driver: json-file
    options: { max-size: "10m", max-file: "5" }

services:
  caddy:
    image: caddy:2.11
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    environment:
      PRODUCTION_DOMAIN: ${PRODUCTION_DOMAIN:?}
      STAGING_DOMAIN: ${STAGING_DOMAIN:?}
    volumes:
      - ./caddy:/etc/caddy:ro
      - caddy_data:/data
      - caddy_config:/config
    logging: *logging

  staging:
    <<: *app
    image: harvestlink:staging-${STAGING_VERSION:-none}
    build:
      context: ./releases/${STAGING_VERSION:-none}
      args:
        NEXT_PUBLIC_SITE_URL: https://${STAGING_DOMAIN:?}
        NEXT_PUBLIC_SUPABASE_URL: ${STAGING_SUPABASE_URL:?}
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${STAGING_SUPABASE_PUBLISHABLE_KEY:?}
        DEPLOYMENT_VERSION: ${STAGING_VERSION:-none}

  production:
    <<: *app
    image: harvestlink:production-${PRODUCTION_VERSION:-none}
    build:
      context: ./releases/${PRODUCTION_VERSION:-none}
      args:
        NEXT_PUBLIC_SITE_URL: https://${PRODUCTION_DOMAIN:?}
        NEXT_PUBLIC_SUPABASE_URL: ${PRODUCTION_SUPABASE_URL:-}
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: ${PRODUCTION_SUPABASE_PUBLISHABLE_KEY:-}
        DEPLOYMENT_VERSION: ${PRODUCTION_VERSION:-none}

volumes:
  caddy_data:
  caddy_config:
```

### `deploy/caddy/Caddyfile`

```text
(app) {
	encode zstd gzip
	header Strict-Transport-Security "max-age=31536000"
	request_body {
		max_size 1MB
	}
}

{$PRODUCTION_DOMAIN} {
	import app
	reverse_proxy production:3000
}

{$STAGING_DOMAIN} {
	import app
	header X-Robots-Tag "noindex"
	reverse_proxy staging:3000
}
```

### `deploy/.env.example`

```text
PRODUCTION_DOMAIN=harvestlink.example
STAGING_DOMAIN=staging.harvestlink.example
STAGING_SUPABASE_URL=
STAGING_SUPABASE_PUBLISHABLE_KEY=
PRODUCTION_SUPABASE_URL=
PRODUCTION_SUPABASE_PUBLISHABLE_KEY=
STAGING_VERSION=
PRODUCTION_VERSION=
```

### `deploy/deploy.sh`

```bash
#!/usr/bin/env bash
# Runs on the VPS. Usage: ./deploy.sh staging|production <commit>
# Using an earlier commit again is the rollback: its image already exists.
set -euo pipefail
cd "$(dirname "$0")"

target="${1:-}"; version="${2:-}"
[[ "$target" =~ ^(staging|production)$ && "$version" =~ ^[0-9a-f]{40}$ ]] \
  || { echo "Usage: ./deploy.sh staging|production <40-character commit>"; exit 1; }

key="${target^^}_VERSION"
previous="$(sed -n "s/^${key}=//p" .env)"

start() {
  sed -i "s/^${key}=.*/${key}=$1/" .env
  docker compose up -d --no-deps --no-build --wait --wait-timeout 90 "$target"
}

if ! docker image inspect "harvestlink:${target}-${version}" >/dev/null 2>&1; then
  if [[ ! -d "releases/$version" ]]; then
    mkdir -p "releases/.new"
    tar -xzf "incoming/$version.tar.gz" -C "releases/.new"
    mv "releases/.new" "releases/$version"
  fi
  env "$key=$version" docker compose build "$target"
fi

if start "$version"; then
  echo "$(date -u +%FT%TZ) $target $version (was ${previous:-none})" | tee -a deployments.log
else
  docker compose logs --tail 50 "$target"
  echo "The new version is not healthy."
  if [[ -n "$previous" ]]; then start "$previous"; echo "Restored $previous."; fi
  exit 1
fi
```

### `scripts/release.mjs`

Add `"release": "node scripts/release.mjs"` to the package scripts, and `.release` to `.gitignore`.

```js
// Runs on the laptop. Usage: npm run release -- staging|production
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const target = process.argv[2];
if (!["staging", "production"].includes(target)) throw new Error("Choose staging or production");

const run = (cmd, args) => execFileSync(cmd, args, { stdio: "inherit" });
const read = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();

if (read("git", ["status", "--porcelain"])) throw new Error("Commit your changes first");
const version = read("git", ["rev-parse", "HEAD"]);
const file = `.release/${version}.tar.gz`;

mkdirSync(".release", { recursive: true });
run("git", ["archive", "--format=tar.gz", "-o", file, "HEAD"]);
run("scp", [file, "harvestlink:/opt/harvestlink/incoming/"]);
run("ssh", ["harvestlink", `/opt/harvestlink/deploy.sh ${target} ${version}`]);
```

`git archive` packs **committed** files only, so `.env.local`, `node_modules` and unfinished work can never be sent by accident.

## 5. Release procedure

1. `npm run verify` passes, and the work is committed locally.
2. If there are migrations: push them to the development project first. **Migrations go before the code that needs them**, and must keep the previous code working.
3. `npm run release -- staging`, then try the change on the staging address.
4. For production: `npx supabase link` to the production project, `npx supabase db push --remote --dry-run`, review, push, then link back to development. Always read the project reference the CLI prints.
5. `npm run release -- production`, then run the smoke test.

A release replaces one container, so expect a few seconds of interruption. That is acceptable for this project.

**Rollback:** `ssh harvestlink "/opt/harvestlink/deploy.sh production <earlier commit>"`. Earlier commits are listed in `/opt/harvestlink/deployments.log`. The old image is still there, so it takes seconds. The database does not roll back, which is why migrations must be backward compatible.

**Before the presentation:** stop releasing once the final rehearsal passes.

**Changing `compose.yaml`, the Caddyfile or `deploy.sh`:** a release does not replace these. Copy them again as in M9 and run `docker compose up -d caddy`, or for a Caddyfile change `docker compose exec -w /etc/caddy caddy caddy reload`.

## 6. Authentication URLs

In Supabase, **Authentication > URL Configuration**:

| Project | Site URL | Redirect URLs |
|---|---|---|
| dev | `http://localhost:3000` | `http://localhost:3000/**`, `https://staging.<domain>/**` |
| prod | `https://<domain>` | Exact production URLs: `/auth/confirm`, and each locale's update-password page |

The email templates use the Site URL, so links in development emails open on the laptop, not on staging.

## 7. Production checklist

- [ ] `npm run verify` passes on the released commit
- [ ] Migrations applied, `supabase migration list --remote` shows no differences
- [ ] Security and Performance Advisors reviewed in Supabase, `private` is not an exposed schema
- [ ] No secret key, database password or demo password anywhere on the VPS
- [ ] Only ports 22, 80 and 443 answer from outside; password and root login over SSH are refused
- [ ] Site URL and redirect URLs set
- [ ] Database opened within the last day (Free projects pause after about a week without activity)
- [ ] The project folder has a backup somewhere other than the laptop

## 8. Smoke test

1. `/api/health` returns `ok`, and `http://` redirects to `https://`.
2. The landing page loads in all three languages. Urdu is right to left and in Nastaliq.
3. Sign in as each demonstration role.
4. Potato H1 shows Faisalabad first at Rs 482,156.
5. The network page draws.
6. Browser console shows no errors.

## 9. Operations

| Task | How |
|---|---|
| See logs | `docker compose logs --tail 200 production` in `/opt/harvestlink`. Kept at 10 MB × 5 files per service |
| Check health | `docker compose ps` |
| Free disk space, monthly | `docker image ls harvestlink`, then remove versions you will not roll back to; `docker builder prune` |
| Update Caddy, monthly | `docker compose pull caddy && docker compose up -d caddy` |
| Update Node.js | `docker pull node:24-bookworm-slim`, then make a new commit and release |
| System updates | Ubuntu installs security updates automatically. Reboot when it asks, containers start again by themselves |

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Build stops with "Killed" or exit code 137 | Out of memory | Add swap (M9) or use a larger VPS |
| Build fails: uncached data outside Suspense | Cache Components rule | Move the read into a child inside `<Suspense>` |
| Build fails on `export const dynamic` or `runtime` | Not allowed with Cache Components | Remove it |
| `bad interpreter: ^M` | Windows line endings | Check `.gitattributes`, copy the script again |
| No HTTPS certificate | DNS does not point to the VPS yet, or port 80 is closed | `docker compose logs caddy`, fix DNS, wait |
| 502 from Caddy | That environment has not been released, or its container is down | `docker compose ps`, then logs |
| `Permission denied (publickey)` | Wrong key or user | Check the `harvestlink` entry in the SSH config |
| "Commit your changes first" | Uncommitted files | Commit locally, then release |
| Sign-in works locally but not on the site | Wrong values at build time | Correct the VPS `.env`, commit, release again |
| Email link opens localhost | Site URL not updated | URL Configuration |
| "Email address not authorized" or no email | Built-in sender limits | Turn off confirmation, or set up SMTP |
| `permission denied for table` (42501) | Missing grant | Add it in a migration |
| Query returns nothing without an error | RLS filtered it | Check role, organization status and policy |
| `db push` reports a history mismatch | Schema changed in the dashboard | `supabase migration list --remote`, then repair with approval |
| Project unavailable | Free project paused | Resume it in the dashboard |
| Every request slow | VPS and Supabase far apart | Check section 2 |
| npm refuses to install TypeScript | TypeScript 7 was selected | Pin 6.0.3 |

A rebuild with changed `.env` values needs a new commit, because an existing image is reused. `git commit --allow-empty -m "rebuild"` is enough.

## 11. Sources

Next.js [self-hosting](https://nextjs.org/docs/app/guides/self-hosting) and [standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output), Caddy [reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy), [HTTPS](https://caddyserver.com/docs/quick-starts/https) and [Docker image](https://hub.docker.com/_/caddy), Docker [on Ubuntu](https://docs.docker.com/engine/install/ubuntu/). Read on 23 December 2026.
