import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { get, insert, run, tx, type Row } from '../db.ts';
import { config } from '../config.ts';
import { endSession, requireAuth, startSession } from '../lib/auth.ts';
import { HttpError, bad, conflict } from '../lib/errors.ts';
import { authLimit, id, parse, signupLimit, text, writeLimit } from '../lib/http.ts';
import { checkNewArea, dropRequest, newArea, ownArea, requestArea } from '../services/areas.ts';

export const auth = Router();

export const password = z.string({ error: 'Password is required.' }).min(8, 'Use at least 8 characters.').max(72, 'Use 72 characters or fewer.')
  .regex(/[A-Za-z]/, 'Include at least one letter.').regex(/\d/, 'Include at least one number.');
export const email = z.string({ error: 'Email is required.' }).trim().toLowerCase().max(160).pipe(z.email('Enter a valid email address.'));

export const publicUser = (u: Row) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, isDemo: Boolean(u.is_demo), tutorialDone: Boolean(u.tutorial_at), createdAt: u.created_at,
  department: u.department_id ? get('SELECT id, name FROM departments WHERE id = ?', u.department_id) : null,
  area: u.area_id ? get('SELECT id, name, name_ur nameUr FROM areas WHERE id = ?', u.area_id) : null,
  ownArea: ownArea(u),
});

// Compared when the account does not exist, so response time does not reveal which emails are registered.
const DUMMY = bcrypt.hashSync('no-such-account', 10);

auth.post('/register', authLimit, signupLimit, async (req, res) => {
  const b = parse(z.object({ name: text(2, 80, 'Name'), email, password, areaId: id('Home area').optional(), newArea: newArea.optional() }), req.body);
  if (b.areaId && !get('SELECT 1 FROM areas WHERE id = ?', b.areaId)) throw bad('Choose a home area.', { areaId: 'Choose a home area.' });
  const own = b.newArea && checkNewArea(b.newArea);
  if (get('SELECT 1 FROM users WHERE email = ?', b.email)) throw conflict('An account with this email already exists. Try signing in.');
  const now = Date.now();
  const hash = await bcrypt.hash(b.password, 10);
  let uid: number;
  try {
    uid = tx(() => {
      const n = insert('users', { name: b.name, email: b.email, password_hash: hash, role: 'CITIZEN', area_id: own ? null : b.areaId ?? null, created_at: now, last_active_at: now });
      if (own) requestArea(n, own, now);
      return n;
    });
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
  if (u.is_demo && !config.demoMode) throw new HttpError(403, 'Demo accounts are switched off on this site.');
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

auth.patch('/me', requireAuth, writeLimit, (req, res) => {
  const b = parse(z.object({ name: text(2, 80, 'Name'), areaId: id('Home area').nullable().optional(), newArea: newArea.optional() }), req.body);
  if (b.areaId && !get('SELECT 1 FROM areas WHERE id = ?', b.areaId)) throw bad('Choose a home area.', { areaId: 'Choose a home area.' });
  const own = b.newArea && checkNewArea(b.newArea);
  // Only citizens have a home area: it decides which nearby reports they see first.
  const change = req.user!.role === 'CITIZEN' && (own || b.areaId !== undefined);
  tx(() => {
    run('UPDATE users SET name = ?, area_id = ? WHERE id = ?', b.name, change ? (own ? null : b.areaId ?? null) : req.user!.area_id, req.user!.id);
    if (change && own) requestArea(req.user!.id, own);
    else if (change) dropRequest(req.user!.id);
  });
  res.json({ user: publicUser(get('SELECT * FROM users WHERE id = ?', req.user!.id)!) });
});

/** Remembers that this person has seen the tutorial. Demo accounts are shared, so there each browser remembers it instead. */
auth.post('/tutorial', requireAuth, writeLimit, (req, res) => {
  if (!req.user!.is_demo) run('UPDATE users SET tutorial_at = COALESCE(tutorial_at, ?) WHERE id = ?', Date.now(), req.user!.id);
  res.json({ ok: true });
});

auth.post('/password', requireAuth, authLimit, async (req, res) => {
  const b = parse(z.object({ current: z.string({ error: 'Enter your current password.' }).min(1, 'Enter your current password.').max(200), next: password }), req.body);
  if (req.user!.is_demo) throw conflict('Demo accounts are shared, so their password cannot be changed.');
  const u = get('SELECT * FROM users WHERE id = ?', req.user!.id)!;
  if (!(await bcrypt.compare(b.current, u.password_hash))) throw bad('Your current password is not correct.', { current: 'This password is not correct.' });
  // A new token version signs out every other device. This one gets a fresh session.
  run('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?', await bcrypt.hash(b.next, 10), u.id);
  startSession(res, get('SELECT * FROM users WHERE id = ?', u.id)!);
  res.json({ ok: true });
});

auth.post('/logout-everywhere', requireAuth, (req, res) => {
  run('UPDATE users SET token_version = token_version + 1 WHERE id = ?', req.user!.id);
  endSession(res);
  res.json({ ok: true });
});
