'use strict';

const config = require('../config');
const { query } = require('../db/pool');
const { hashPassword, verifyPassword, validatePasswordPolicy } = require('../lib/passwords');
const { randomToken, sha256 } = require('../lib/tokens');
const { conflict, unauthorized, validation, notFound, forbidden } = require('../lib/errors');

const SESSION_TTL_MS = config.session.ttlDays * 24 * 60 * 60 * 1000;

function normalizeEmail(email) {
  return String(email).trim().toLowerCase();
}

function publicUser(row) {
  return {
    id: String(row.id),
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at || null,
  };
}

async function createSession(userId, { userAgent, ip } = {}) {
  const token = randomToken(32);
  const csrfToken = randomToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await query(
    `INSERT INTO sessions (user_id, token_hash, csrf_token, user_agent, ip_address, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, sha256(token), csrfToken, userAgent ? String(userAgent).slice(0, 500) : null, ip || null, expiresAt]
  );

  // Opportunistic cleanup; harmless if it fails.
  query("DELETE FROM sessions WHERE expires_at < now() - interval '7 days'").catch(() => {});

  return { token, csrfToken, expiresAt };
}

async function register({ email, password, displayName, userAgent, ip }) {
  const policyError = validatePasswordPolicy(password);
  if (policyError) throw validation(policyError, { field: 'password' });

  const passwordHash = await hashPassword(password);
  let row;
  try {
    const result = await query(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, $2, $3)
       RETURNING id, email, display_name, role, created_at, last_login_at`,
      [normalizeEmail(email), passwordHash, displayName]
    );
    row = result.rows[0];
  } catch (error) {
    if (error.code === '23505') {
      throw conflict('An account with this email already exists.');
    }
    throw error;
  }

  const session = await createSession(row.id, { userAgent, ip });
  return { user: publicUser(row), session };
}

async function login({ email, password, userAgent, ip }) {
  const { rows } = await query(
    `SELECT id, email, display_name, role, password_hash, is_active, created_at, last_login_at
       FROM users WHERE email = $1`,
    [normalizeEmail(email)]
  );
  const row = rows[0];
  const valid = row ? await verifyPassword(password, row.password_hash) : false;
  if (!row || !row.is_active || !valid) {
    throw unauthorized('Incorrect email or password.');
  }

  const updated = await query(
    'UPDATE users SET last_login_at = now() WHERE id = $1 RETURNING last_login_at',
    [row.id]
  );
  row.last_login_at = updated.rows[0].last_login_at;

  const session = await createSession(row.id, { userAgent, ip });
  return { user: publicUser(row), session };
}

async function logout(sessionId) {
  await query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [sessionId]);
}

async function changePassword({ userId, sessionId, currentPassword, newPassword }) {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (rows.length === 0) throw notFound('User not found.');

  const valid = await verifyPassword(currentPassword, rows[0].password_hash);
  if (!valid) throw forbidden('The current password is incorrect.');

  const policyError = validatePasswordPolicy(newPassword);
  if (policyError) throw validation(policyError, { field: 'newPassword' });

  const hash = await hashPassword(newPassword);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, userId]);
  await query(
    'UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL',
    [userId, sessionId]
  );
}

async function getProfile(userId) {
  const { rows } = await query(
    `SELECT id, email, display_name, role, created_at, last_login_at
       FROM users WHERE id = $1`,
    [userId]
  );
  if (rows.length === 0) throw notFound('User not found.');
  return publicUser(rows[0]);
}

async function updateProfile(userId, { displayName }) {
  const { rows } = await query(
    `UPDATE users SET display_name = $1 WHERE id = $2
     RETURNING id, email, display_name, role, created_at, last_login_at`,
    [displayName, userId]
  );
  if (rows.length === 0) throw notFound('User not found.');
  return publicUser(rows[0]);
}

module.exports = {
  register,
  login,
  logout,
  changePassword,
  getProfile,
  updateProfile,
  publicUser,
  normalizeEmail,
};
