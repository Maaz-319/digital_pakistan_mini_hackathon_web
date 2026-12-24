# Security

## Reporting a vulnerability

This is a self-hosted application. Report security issues privately to the
maintainer of your deployment; do not open a public issue containing an exploit
or customer data.

## Threat model

Protected assets:

- household financial records, farm and crop records, buyer/payment records,
- account credentials and active sessions,
- research source credentials (search API keys),
- the integrity of collected market and opportunity data.

Primary adversaries considered: unauthenticated internet clients, an
authenticated user trying to access another user's records, cross-site request
forgery, SQL injection, stored/reflected XSS, credential stuffing, and source
manipulation that injects fabricated business records.

## Controls

### Passwords

- **scrypt** with N=16384, r=8, p=1, 64-byte derived key and a random 16-byte salt.
- Constant-time verification with `crypto.timingSafeEqual`.
- Policy: at least 10 characters with a letter and a number; maximum 200.
- Only the hash is stored. Passwords are never logged or returned.

### Sessions

- 256-bit random tokens; only their SHA-256 hash is stored in PostgreSQL.
- `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when HTTPS is used.
- Expiry (`SESSION_TTL_DAYS`), revocation on logout and on password change
  (other sessions), and per-request validity checks against the active user.
- Server-side sessions mean a stolen database dump does not directly expose
  usable session tokens.

### CSRF

- Per-session CSRF token required in `X-CSRF-Token` for POST/PATCH/PUT/DELETE.
- A present `Origin` header must match `APP_ORIGIN` exactly.
- Login/registration (no session yet) rely on origin checking plus rate limits.

### Authorization

- Every private query is scoped by `user_id` from the verified session, never
  from a request parameter.
- Child tables use composite foreign keys `(parent_id, user_id)` so a user
  cannot attach a record to another user's farm, sale or budget even with a
  direct database write.
- Admin endpoints use `requireAdmin`; the role is read from the database per
  request.
- Object access failures return 404 rather than confirming existence.

### SQL injection

- All values are passed as parameterized query arguments.
- Dynamic SQL is limited to fixed fragments (for example filter clauses built
  from a closed set of conditions), never to user-controlled identifiers.

### XSS and browser hardening

- The frontend escapes every dynamic value before inserting HTML; element
  creation and event listeners are used for interaction.
- No external scripts, fonts, CDNs or trackers.
- CSP: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none';
  frame-ancestors 'none'; form-action 'self'`.
  `'unsafe-inline'` applies to styles only, because chart geometry uses style
  attributes; no inline script is allowed.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, restrictive
  `Permissions-Policy`, and HSTS when cookies are secure.

### Input validation and abuse limits

- Field-level validation for strings, lengths, enums, dates, ids and decimal
  amounts (returned as exact decimal strings).
- JSON body limit 256 KB; parser config limited to 50 KB.
- Auth attempts rate-limited per IP (fixed window, in-memory).
- Request bodies are not logged; errors never echo secrets.

### Secrets

- API keys and database credentials exist only in the server environment.
- Frontend code never receives secrets.
- Source records reference a credential **environment variable name**, not its
  value. Status pages show only "Present"/"Missing".
- `.env` is git-ignored; `.env.example` contains placeholders only.

### Data integrity as a security property

- Mandi prices require administrator verification before publication.
- Opportunities require a real source URL and publication date.
- Financial amounts are extracted only with an explicit currency marker and
  financial context.
- Old announcements cannot become "active" through automatic classification.
- Imported raw articles, evidence and versions are retained for auditability.

## Deployment checklist

- [ ] Use HTTPS and set `COOKIE_SECURE=true`, `APP_ORIGIN=https://...`.
- [ ] Set `TRUST_PROXY=true` only behind a trusted reverse proxy.
- [ ] Give the application database role no superuser/createdb/createrole rights.
- [ ] Use a unique strong database password; store `.env` with restrictive
      file permissions.
- [ ] Keep the research API key out of shell history if possible (secret file
      or environment manager).
- [ ] Run `npm audit` and update dependencies regularly.
- [ ] Back up PostgreSQL and test restores.
- [ ] Restrict access to the admin account; create one administrator per
      deployment and use the CLI (`npm run admin:create -- --promote`) for
      changes.
- [ ] Review the mandi verification queue before trusting newly collected
      prices.
- [ ] Monitor `/api/health` and research job failures.

## Known limitations and hardening roadmap

- No email verification, password reset or MFA yet.
- Rate limiting is per-process; use a shared store (e.g. Redis) with multiple
  instances.
- Login responses use a generic error, but a missing user does less hashing
  work than an existing one; an always-hash dummy verification would remove the
  timing difference.
- No full audit log yet beyond verification records, research jobs and coverage
  logs.
- Account deletion and admin user management are not exposed in the UI.
- The CSP allows inline **styles** (not scripts) for chart geometry.
- Collection fetches do not parse robots.txt automatically; administrators must
  register sources whose terms permit automated access.
- Dependencies are pinned by `package-lock.json`; review updates with
  `npm audit` before deploying.
