const crypto = require('node:crypto');
const { SESSION_COOKIE_NAME, SESSION_TTL_HOURS } = require('../config');
const { getDb } = require('../db/connection');

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(value);
  }
  return cookies;
}

function getTokenFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

function createSession(userId, db = getDb()) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  return { token, expiresAt };
}

function deleteSession(token, db = getDb()) {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

function getUserByToken(token, db = getDb()) {
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT
        s.token AS session_token,
        s.expires_at,
        u.id,
        u.full_name,
        u.email,
        u.role,
        u.university_id,
        u.preferred_lang,
        un.name AS university_name,
        un.name_ur AS university_name_ur,
        un.short_code AS university_short_code,
        un.province AS university_province,
        un.city AS university_city,
        un.city_ur AS university_city_ur,
        sp.current_semester
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      JOIN universities un ON un.id = u.university_id
      LEFT JOIN student_profiles sp ON sp.user_id = u.id
      WHERE s.token = ?`
    )
    .get(token);

  if (!row) return null;

  if (Date.parse(row.expires_at) <= Date.now()) {
    deleteSession(token, db);
    return null;
  }

  return row;
}

function setSessionCookie(res, token) {
  const maxAgeSeconds = SESSION_TTL_HOURS * 3600;
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`
  );
}

function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

module.exports = {
  getTokenFromRequest,
  createSession,
  deleteSession,
  getUserByToken,
  setSessionCookie,
  clearSessionCookie,
};
