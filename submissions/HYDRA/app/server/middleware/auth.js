'use strict';

const config = require('../config');
const { query } = require('../db/pool');
const { unauthorized, forbidden } = require('../lib/errors');
const { parseCookies, serializeCookie, sha256, safeEqual } = require('../lib/tokens');

const SESSION_TOUCH_MS = 5 * 60 * 1000;

/**
 * Resolves the session cookie (if any) into req.auth. Never throws for an
 * invalid/expired session; it simply behaves as anonymous.
 */
async function attachAuth(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie || '');
    const token = cookies[config.session.cookieName];
    if (!token) return next();

    const { rows } = await query(
      `SELECT s.id AS session_id, s.csrf_token, s.expires_at, s.last_used_at,
              u.id AS user_id, u.email, u.display_name, u.role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1
          AND s.revoked_at IS NULL
          AND s.expires_at > now()
          AND u.is_active = true`,
      [sha256(token)]
    );

    if (rows.length === 0) {
      clearSessionCookie(res);
      return next();
    }

    const row = rows[0];
    if (Date.now() - new Date(row.last_used_at).getTime() > SESSION_TOUCH_MS) {
      query('UPDATE sessions SET last_used_at = now() WHERE id = $1', [row.session_id]).catch(() => {});
    }

    req.auth = {
      sessionId: row.session_id,
      csrfToken: row.csrf_token,
      userId: row.user_id,
      email: row.email,
      displayName: row.display_name,
      role: row.role,
      expiresAt: row.expires_at,
    };
    return next();
  } catch (error) {
    // Database outage: the health endpoint reports it; protected routes will
    // fail with a 503 through the error handler.
    return next(error);
  }
}

function requireAuth(req, res, next) {
  if (!req.auth) return next(unauthorized());
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.auth) return next(unauthorized());
  if (req.auth.role !== 'admin') return next(forbidden('Administrator access is required.'));
  return next();
}

/**
 * CSRF protection for state-changing requests.
 * - Rejects a present-but-foreign Origin header.
 * - For authenticated requests, requires the per-session CSRF token in
 *   X-CSRF-Token. Login/register rely on Origin checking + rate limiting.
 */
function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();

  const origin = req.headers.origin;
  if (origin && origin !== config.appOrigin) {
    return next(forbidden('Request origin is not allowed.'));
  }

  if (!req.auth) return next();

  const token = req.headers['x-csrf-token'];
  if (!token || !safeEqual(token, req.auth.csrfToken)) {
    return next(forbidden('Missing or invalid CSRF token.'));
  }
  return next();
}

function setSessionCookie(res, token, expiresAt) {
  res.setHeader(
    'Set-Cookie',
    serializeCookie(config.session.cookieName, token, {
      httpOnly: true,
      secure: config.session.secure,
      sameSite: 'Lax',
      path: '/',
      expires: expiresAt,
    })
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    serializeCookie(config.session.cookieName, '', {
      httpOnly: true,
      secure: config.session.secure,
      sameSite: 'Lax',
      path: '/',
      maxAge: 0,
    })
  );
}

module.exports = {
  attachAuth,
  requireAuth,
  requireAdmin,
  csrfProtection,
  setSessionCookie,
  clearSessionCookie,
};
