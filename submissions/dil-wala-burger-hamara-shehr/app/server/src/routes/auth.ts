import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { get, insert, run, type Row } from '../db.ts';
import { endSession, requireAuth, startSession } from '../lib/auth.ts';
import { HttpError, bad, conflict } from '../lib/errors.ts';
import { authLimit, id, parse, text } from '../lib/http.ts';

export const auth = Router();

export const password = z.string({ error: 'Password is required.' }).min(8, 'Use at least 8 characters.').max(72, 'Use 72 characters or fewer.')
  .regex(/[A-Za-z]/, 'Include at least one letter.').regex(/\d/, 'Include at least one number.');
export const email = z.string({ error: 'Email is required.' }).trim().toLowerCase().max(160).pipe(z.email('Enter a valid email address.'));

export const publicUser = (u: Row) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, isDemo: Boolean(u.is_demo), createdAt: u.created_at,
  department: u.department_id ? get('SELECT id, name FROM departments WHERE id = ?', u.department_id) : null,
  area: u.area_id ? get('SELECT id, name, name_ur nameUr FROM areas WHERE id = ?', u.area_id) : null,
});

// Compared when the account does not exist, so response time does not reveal which emails are registered.
const DUMMY = bcrypt.hashSync('no-such-account', 10);

auth.post('/register', authLimit, async (req, res) => {
  const b = parse(z.object({ name: text(2, 80, 'Name'), email, password, areaId: id('Home area').optional() }), req.body);
  if (b.areaId && !get('SELECT 1 FROM areas WHERE id = ?', b.areaId)) throw bad('Choose a home area.', { areaId: 'Choose a home area.' });
  if (get('SELECT 1 FROM users WHERE email = ?', b.email)) throw conflict('An account with this email already exists. Try signing in.');
  const now = Date.now();
  const hash = await bcrypt.hash(b.password, 10);
  let uid: number;
  try {
    uid = insert('users', { name: b.name, email: b.email, password_hash: hash, role: 'CITIZEN', area_id: b.areaId ?? null, created_at: now, last_active_at: now });
  } catch {
    throw conflict('An account with this email already exists. Try signing in.');
  }
  const u = get('SELECT * FROM users WHERE id = ?', uid)!;
  startSession(res, u);
  res.status(201).json({ user: publicUser(u) });
});

auth.post('/login', authLimit, async (req, res) => {
  const b = parse(z.object({ email, password: z.string({ error: 'Password is required.' }).min(1, 'Password is required.').max(200) }), req.body);
  const u = get('SELECT * FROM users WHERE email = ?', b.email);
  const ok = await bcrypt.compare(b.password, u?.password_hash ?? DUMMY);
  if (!u || !ok) throw new HttpError(401, 'That email and password do not match.');
  if (!u.active) throw new HttpError(403, 'This account is suspended. Contact an administrator.');
  run('UPDATE users SET last_active_at = ? WHERE id = ?', Date.now(), u.id);
  startSession(res, u);
  res.json({ user: publicUser(u) });
});

auth.post('/logout', (_req, res) => {
  endSession(res);
  res.json({ ok: true });
});

// A signed-out visitor is a normal state here, not an error.
auth.get('/me', (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

auth.post('/logout-everywhere', requireAuth, (req, res) => {
  run('UPDATE users SET token_version = token_version + 1 WHERE id = ?', req.user!.id);
  endSession(res);
  res.json({ ok: true });
});
