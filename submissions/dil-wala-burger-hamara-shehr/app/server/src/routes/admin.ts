import { existsSync, readdirSync, statSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { cityFor } from '../../../shared/cities.ts';
import { distanceM, inPakistan } from '../../../shared/rules.ts';
import { UPLOAD_DIR, config } from '../config.ts';
import { all, get, insert, run, tx } from '../db.ts';
import { requireRole } from '../lib/auth.ts';
import { bad, conflict, notFound } from '../lib/errors.ts';
import { id, optionalText, paging, parse, text, writeLimit } from '../lib/http.ts';
import { settle } from '../services/areas.ts';
import { areaFor, decideFlag, parseRef, ref, ruleOnDispute } from '../services/complaints.ts';
import { analytics, healthScores } from '../services/stats.ts';
import { email, password } from './auth.ts';
import { page, parseFilters, search } from './complaints.ts';

export const admin = Router();
admin.use(requireRole('ADMIN'), writeLimit);

const log = (actor: number, action: string, detail: string) => insert('admin_log', { actor_id: actor, action, detail, created_at: Date.now() });
const count = (sql: string) => get<{ n: number }>(sql)!.n;
const like = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`;

admin.get('/overview', (_req, res) => {
  const a = analytics();
  res.json({
    totals: a.totals, groups: a.groups, departments: a.departments, demoRecords: a.demoRecords, trend: a.trend, priorities: a.priorities, cities: a.cities,
    users: count("SELECT COUNT(*) n FROM users WHERE role = 'CITIZEN'"),
    officers: count("SELECT COUNT(*) n FROM users WHERE role = 'OFFICER'"),
    disputes: count("SELECT COUNT(*) n FROM complaints WHERE status = 'DISPUTED'"),
    flags: count("SELECT COUNT(*) n FROM flags WHERE status = 'OPEN'"),
    duplicates: count("SELECT COUNT(*) n FROM duplicates WHERE status = 'OPEN'"),
    areaRequests: count("SELECT COUNT(*) n FROM area_requests WHERE status = 'OPEN'"),
    recent: audit('', '', 8, 0).items,
  });
});

/** What this installation is running with. Read-only: these values come from the environment and shared/rules.ts. */
admin.get('/system', (_req, res) => {
  const host = (u: string) => { try { return new URL(u).host; } catch { return null; } };
  res.json({
    demoMode: config.demoMode, geocoder: host(config.geocoderUrl), secureCookies: config.secureCookie, node: process.version, uptimeS: Math.round(process.uptime()),
    // Recent changes wait in the -wal file until SQLite folds them in.
    databaseBytes: [config.dbFile, `${config.dbFile}-wal`].reduce((n, f) => n + (existsSync(f) ? statSync(f).size : 0), 0), uploads: readdirSync(UPLOAD_DIR).length,
    records: {
      complaints: count('SELECT COUNT(*) n FROM complaints'), demoComplaints: count('SELECT COUNT(*) n FROM complaints WHERE is_demo = 1'),
      ledgerEntries: count('SELECT COUNT(*) n FROM events'), users: count('SELECT COUNT(*) n FROM users'), demoUsers: count('SELECT COUNT(*) n FROM users WHERE is_demo = 1'),
      areas: count('SELECT COUNT(*) n FROM areas'),
    },
  });
});

/* ---------- Complaints under review ---------- */

admin.get('/disputes', (_req, res) => {
  res.json({ items: search(parseFilters({}), ["c.status = 'DISPUTED'"]).map((c) => ({
    ...c,
    votes: all('SELECT vote, comment, created_at createdAt FROM resolution_votes WHERE complaint_id = ? ORDER BY id DESC', c.id),
    after: get("SELECT url FROM evidence WHERE complaint_id = ? AND kind = 'RESOLUTION' ORDER BY id DESC LIMIT 1", c.id)?.url ?? null,
  })) });
});
admin.post('/disputes/:ref', (req, res) => {
  const b = parse(z.object({ decision: z.enum(['REOPEN', 'ACCEPT_FIX']), note: text(10, 500, 'Reason') }), req.body);
  ruleOnDispute(req.user!, parseRef(req.params.ref), b.decision, b.note);
  res.json({ ok: true });
});
admin.get('/flags', (req, res) => {
  const open = req.query.status !== 'all';
  res.json({ items: all(`SELECT f.id, f.reason, f.status, f.decision_note decisionNote, f.created_at createdAt, f.complaint_id, c.title, c.status complaintStatus, c.confirmations
    FROM flags f JOIN complaints c ON c.id = f.complaint_id ${open ? "WHERE f.status = 'OPEN'" : ''} ORDER BY f.created_at DESC LIMIT 200`).map(({ complaint_id, ...f }) => ({ ...f, ref: ref(complaint_id) })) });
});
admin.post('/flags/:id', (req, res) => {
  const b = parse(z.object({ decision: z.enum(['UPHELD', 'DISMISSED']), note: text(10, 500, 'Reason') }), req.body);
  decideFlag(req.user!, Number(req.params.id), b.decision, b.note);
  res.json({ ok: true });
});
admin.get('/duplicates', (_req, res) => {
  res.json({ items: all(`SELECT d.id, d.complaint_id, d.other_id, d.distance_m, a.title, a.status, b.title otherTitle, b.status otherStatus, a.created_at createdAt
    FROM duplicates d JOIN complaints a ON a.id = d.complaint_id JOIN complaints b ON b.id = d.other_id WHERE d.status = 'OPEN' ORDER BY d.id DESC LIMIT 200`)
    .map(({ complaint_id, other_id, distance_m, ...d }) => ({ ...d, ref: ref(complaint_id), otherRef: ref(other_id), distanceM: Math.round(distance_m) })) });
});
admin.get('/complaints', (req, res) => {
  res.json(page(search(parseFilters(req.query)), req.query));
});

/* ---------- Users ---------- */

admin.get('/users', (req, res) => {
  const f = parse(paging.extend({ q: z.string().trim().max(80).default(''), role: z.enum(['CITIZEN', 'OFFICER', 'ADMIN']).optional(), sort: z.enum(['name', 'role', 'place', 'active', 'reports', 'confirmations', 'status']).default('role'), dir: z.enum(['asc', 'desc']).default('asc') }), req.query);
  const by = { name: 'u.name', role: 'u.role', place: 'COALESCE(d.name, a.name, r.name)', active: 'u.last_active_at', reports: 'reports', confirmations: 'confirmations', status: 'u.active' }[f.sort];
  const where = `WHERE (u.name LIKE ? ESCAPE '\\' OR u.email LIKE ? ESCAPE '\\') ${f.role ? 'AND u.role = ?' : ''}`;
  const p = [like(f.q), like(f.q), ...(f.role ? [f.role] : [])];
  res.json({
    items: all(`SELECT u.id, u.name, u.email, u.role, u.active, u.is_demo isDemo, u.department_id departmentId, d.name department, COALESCE(a.name, r.name || ' (not listed)') area, u.created_at createdAt, u.last_active_at lastActiveAt,
      (SELECT COUNT(*) FROM complaints c WHERE c.reporter_id = u.id) reports, (SELECT COUNT(*) FROM verifications v WHERE v.user_id = u.id) confirmations
      FROM users u LEFT JOIN departments d ON d.id = u.department_id LEFT JOIN areas a ON a.id = u.area_id LEFT JOIN area_requests r ON r.user_id = u.id ${where} ORDER BY ${by} ${f.dir}, u.name LIMIT ? OFFSET ?`, ...p, f.pageSize, (f.page - 1) * f.pageSize),
    total: get<{ n: number }>(`SELECT COUNT(*) n FROM users u ${where}`, ...p)!.n, page: f.page, pageSize: f.pageSize,
  });
});
const department = (d: number | undefined) => {
  if (!d || !get('SELECT 1 FROM departments WHERE id = ? AND active = 1', d)) throw bad('Choose a department.', { departmentId: 'Choose a department.' });
  return d;
};
admin.post('/officers', async (req, res) => {
  const b = parse(z.object({ name: text(2, 80, 'Name'), email, password, departmentId: id('Department') }), req.body);
  department(b.departmentId);
  if (get('SELECT 1 FROM users WHERE email = ?', b.email)) throw conflict('An account with this email already exists.');
  const now = Date.now();
  const hash = await bcrypt.hash(b.password, 10);
  // The same form sent twice can pass the check above together, because hashing takes a moment.
  try { insert('users', { name: b.name, email: b.email, password_hash: hash, role: 'OFFICER', department_id: b.departmentId, created_at: now, last_active_at: now }); } catch (e) { unique(e, 'An account with this email already exists.'); }
  log(req.user!.id, 'OFFICER_CREATED', `${b.name} (${b.email})`);
  res.status(201).json({ ok: true });
});
admin.patch('/users/:id', (req, res) => {
  const b = parse(z.object({ active: z.boolean().optional(), departmentId: id('Department').optional() }), req.body);
  const u = get('SELECT * FROM users WHERE id = ?', Number(req.params.id));
  if (!u) throw notFound();
  if (u.id === req.user!.id) throw conflict('You cannot change your own account here.');
  tx(() => {
    if (b.active !== undefined) {
      run('UPDATE users SET active = ?, token_version = token_version + 1 WHERE id = ?', b.active ? 1 : 0, u.id);
      log(req.user!.id, b.active ? 'USER_RESTORED' : 'USER_SUSPENDED', `${u.name} (${u.email})`);
    }
    if (b.departmentId !== undefined) {
      if (u.role !== 'OFFICER') throw bad('Only officers belong to a department.');
      run('UPDATE users SET department_id = ? WHERE id = ?', department(b.departmentId), u.id);
      log(req.user!.id, 'OFFICER_MOVED', `${u.name} to ${get('SELECT name FROM departments WHERE id = ?', b.departmentId)!.name}`);
    }
  });
  res.json({ ok: true });
});

/* ---------- Departments, field teams, categories ---------- */

admin.get('/departments', (_req, res) => {
  res.json({
    items: all('SELECT id, name, active FROM departments ORDER BY name').map((d) => ({
      ...d,
      officers: get('SELECT COUNT(*) n FROM users WHERE department_id = ? AND active = 1', d.id)!.n,
      workers: all('SELECT id, name, active FROM workers WHERE department_id = ? ORDER BY name', d.id),
    })),
    categories: all('SELECT k.id, k.key, k.label, k.label_ur labelUr, k.department_id departmentId, k.active, (SELECT COUNT(*) FROM complaints c WHERE c.category_id = k.id) reports FROM categories k ORDER BY k.id'),
  });
});
/** A name written only in Urdu leaves no Latin letters for a key, so it gets a unique one. */
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `item-${Date.now().toString(36)}`;
const unique = (e: unknown, m: string): never => {
  throw String(e).includes('UNIQUE') ? conflict(m) : e;
};
admin.post('/departments', (req, res) => {
  const b = parse(z.object({ name: text(2, 60, 'Name') }), req.body);
  try { insert('departments', { key: slug(b.name), name: b.name }); } catch (e) { unique(e, 'A department with this name already exists.'); }
  log(req.user!.id, 'DEPARTMENT_CREATED', b.name);
  res.status(201).json({ ok: true });
});
admin.patch('/departments/:id', (req, res) => {
  const b = parse(z.object({ name: text(2, 60, 'Name') }), req.body);
  const d = get('SELECT * FROM departments WHERE id = ?', Number(req.params.id));
  if (!d) throw notFound();
  run('UPDATE departments SET name = ? WHERE id = ?', b.name, d.id);
  log(req.user!.id, 'DEPARTMENT_RENAMED', `${d.name} → ${b.name}`);
  res.json({ ok: true });
});
admin.post('/workers', (req, res) => {
  const b = parse(z.object({ name: text(2, 60, 'Team name'), departmentId: id('Department') }), req.body);
  department(b.departmentId);
  insert('workers', { name: b.name, department_id: b.departmentId });
  log(req.user!.id, 'TEAM_CREATED', b.name);
  res.status(201).json({ ok: true });
});
admin.patch('/workers/:id', (req, res) => {
  const b = parse(z.object({ active: z.boolean() }), req.body);
  const w = get('SELECT * FROM workers WHERE id = ?', Number(req.params.id));
  if (!w) throw notFound();
  run('UPDATE workers SET active = ? WHERE id = ?', b.active ? 1 : 0, w.id);
  log(req.user!.id, b.active ? 'TEAM_RESTORED' : 'TEAM_RETIRED', w.name);
  res.json({ ok: true });
});
const category = z.object({ label: text(3, 60, 'Name'), labelUr: optionalText(60), departmentId: id('Department') });
admin.post('/categories', (req, res) => {
  const b = parse(category, req.body);
  department(b.departmentId);
  try { insert('categories', { key: slug(b.label), label: b.label, label_ur: b.labelUr, department_id: b.departmentId }); } catch (e) { unique(e, 'A category with this name already exists.'); }
  log(req.user!.id, 'CATEGORY_CREATED', b.label);
  res.status(201).json({ ok: true });
});
admin.patch('/categories/:id', (req, res) => {
  const b = parse(category.partial().extend({ labelUr: z.string().trim().max(60).optional(), active: z.boolean().optional() }), req.body);
  const k = get('SELECT * FROM categories WHERE id = ?', Number(req.params.id));
  if (!k) throw notFound();
  if (b.departmentId) department(b.departmentId);
  run('UPDATE categories SET label = ?, label_ur = ?, department_id = ?, active = ? WHERE id = ?', b.label ?? k.label, b.labelUr ?? k.label_ur, b.departmentId ?? k.department_id, b.active === undefined ? k.active : b.active ? 1 : 0, k.id);
  log(req.user!.id, 'CATEGORY_UPDATED', b.label ?? k.label);
  res.json({ ok: true });
});

/* ---------- Areas ---------- */

admin.get('/areas', (_req, res) => {
  res.json({ items: healthScores() });
});
const area = z.object({
  name: text(2, 60, 'Name'), nameUr: optionalText(60),
  lat: z.coerce.number({ error: 'Latitude is required.' }), lng: z.coerce.number({ error: 'Longitude is required.' }),
  radiusM: z.coerce.number({ error: 'Radius is required.' }).int().min(200, 'Use at least 200 metres.').max(20_000, 'Use 20 km or less.'),
  population: z.coerce.number().int().min(100, 'Use at least 100 residents.').max(20_000_000).nullable().default(null), populationSource: optionalText(200),
});
const saveArea = (b: z.infer<typeof area>) => {
  if (!inPakistan(b.lat, b.lng)) throw bad('The centre must be inside Pakistan.', { lat: 'Outside Pakistan.' });
  if (b.population && !b.populationSource) throw bad('Say where the resident figure comes from.', { populationSource: 'A source is required.' });
  return { name: b.name, name_ur: b.nameUr, lat: b.lat, lng: b.lng, radius_m: b.radiusM, population: b.population, population_source: b.population ? b.populationSource : '' };
};
/** Boundaries decide which area a report counts towards, so changing one re-files every report. */
const refile = () => {
  for (const c of all('SELECT id, lat, lng, area_id FROM complaints')) {
    const a = areaFor(c.lat, c.lng)?.id ?? null;
    if (a !== c.area_id) run('UPDATE complaints SET area_id = ? WHERE id = ?', a, c.id);
  }
};
const openRequest = (n: number) => {
  const r = get("SELECT * FROM area_requests WHERE id = ? AND status = 'OPEN'", n);
  if (!r) throw notFound('This request was already answered, or the citizen changed it.');
  return r;
};
admin.get('/area-requests', (_req, res) => {
  const unfiled = all('SELECT lat, lng FROM complaints WHERE area_id IS NULL');
  res.json({ items: all("SELECT r.id, r.name, r.lat, r.lng, r.created_at createdAt, u.name person FROM area_requests r JOIN users u ON u.id = r.user_id WHERE r.status = 'OPEN' ORDER BY r.created_at, r.id")
    .map((r) => {
      const inside = areaFor(r.lat, r.lng);
      return { ...r, city: cityFor(r.lat, r.lng)?.key ?? null, inside: inside ? { id: inside.id, name: inside.name } : null, reports: unfiled.filter((c) => distanceM(r.lat, r.lng, c.lat, c.lng) <= 1500).length };
    }) });
});
/** Answers without adding an area: the citizen is moved to a listed one, or told why not. */
admin.post('/area-requests/:id', (req, res) => {
  const b = parse(z.object({ areaId: id('Area').nullable(), note: optionalText(300) }), req.body);
  const r = openRequest(Number(req.params.id));
  const listed = b.areaId ? get('SELECT * FROM areas WHERE id = ?', b.areaId) : undefined;
  if (b.areaId && !listed) throw bad('Choose an area.', { areaId: 'Choose an area.' });
  if (!listed && b.note.length < 10) throw bad('Reason needs at least 10 characters.', { note: 'Reason needs at least 10 characters.' });
  tx(() => {
    settle(r, req.user!.id, listed ? { status: 'LINKED', area: listed } : { status: 'DECLINED' }, b.note);
    log(req.user!.id, listed ? 'AREA_REQUEST_LINKED' : 'AREA_REQUEST_DECLINED', listed ? `${r.name}: ${listed.name}` : `${r.name}: ${b.note}`);
  });
  res.json({ ok: true });
});
admin.post('/areas', (req, res) => {
  const row = saveArea(parse(area, req.body));
  const { requestId } = parse(z.object({ requestId: id('Request').optional() }), req.body);
  const asked = requestId ? openRequest(requestId) : null;
  try {
    tx(() => {
      const made = { id: insert('areas', row), ...row };
      refile();
      log(req.user!.id, 'AREA_CREATED', row.name);
      // Neighbours who asked for the same name inside the new boundary are answered together.
      const names = [row.name, asked?.name].map((n) => n?.toLowerCase());
      for (const r of all("SELECT * FROM area_requests WHERE status = 'OPEN'"))
        if (r.id === asked?.id || (names.includes(r.name.toLowerCase()) && distanceM(r.lat, r.lng, row.lat, row.lng) <= row.radius_m)) settle(r, req.user!.id, { status: 'ADDED', area: made }, '');
    });
  } catch (e) { unique(e, 'An area with this name already exists.'); }
  res.status(201).json({ ok: true });
});
admin.put('/areas/:id', (req, res) => {
  const row = saveArea(parse(area, req.body));
  if (!get('SELECT 1 FROM areas WHERE id = ?', Number(req.params.id))) throw notFound();
  try {
    tx(() => {
      run(`UPDATE areas SET ${Object.keys(row).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...Object.values(row), Number(req.params.id));
      refile();
      log(req.user!.id, 'AREA_UPDATED', `${row.name}: radius ${row.radius_m} m, residents ${row.population ?? 'not set'}`);
    });
  } catch (e) { unique(e, 'An area with this name already exists.'); }
  res.json({ ok: true });
});

/* ---------- Audit log ---------- */

function audit(q: string, kind: string, limit: number, offset: number) {
  const base = `SELECT 'C' || e.id id, 'complaint' kind, e.type action, 'HS-' || e.complaint_id ref, e.note detail, e.actor_role role, u.name actor, e.created_at createdAt, e.id seq FROM events e LEFT JOIN users u ON u.id = e.actor_id
    UNION ALL SELECT 'A' || l.id, 'admin', l.action, NULL, l.detail, 'ADMIN', u.name, l.created_at, l.id FROM admin_log l LEFT JOIN users u ON u.id = l.actor_id`;
  const where = `WHERE (action LIKE ? ESCAPE '\\' OR detail LIKE ? ESCAPE '\\' OR COALESCE(ref,'') LIKE ? ESCAPE '\\' OR COALESCE(actor,'') LIKE ? ESCAPE '\\') ${kind ? 'AND kind = ?' : ''}`;
  const p = [like(q.replace(/ /g, '_')).replace(/\\_/g, '_'), like(q), like(q), like(q), ...(kind ? [kind] : [])];
  return {
    items: all(`SELECT * FROM (${base}) ${where} ORDER BY createdAt DESC, seq DESC LIMIT ? OFFSET ?`, ...p, limit, offset),
    total: get<{ n: number }>(`SELECT COUNT(*) n FROM (${base}) ${where}`, ...p)!.n,
  };
}
admin.get('/audit', (req, res) => {
  const f = parse(paging.extend({ q: z.string().trim().max(80).default(''), kind: z.enum(['', 'complaint', 'admin']).default('') }), req.query);
  res.json({ ...audit(f.q, f.kind, f.pageSize, (f.page - 1) * f.pageSize), page: f.page, pageSize: f.pageSize });
});
