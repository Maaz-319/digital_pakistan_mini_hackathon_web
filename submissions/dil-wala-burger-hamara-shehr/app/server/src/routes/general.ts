import { Router } from 'express';
import { z } from 'zod';
import { cityByKey, cityFor } from '../../../shared/cities.ts';
import { CLOSED, DAY, RESOLVED, distanceM, type Status } from '../../../shared/rules.ts';
import { config } from '../config.ts';
import { all, get, run } from '../db.ts';
import { requireAuth, requireRole } from '../lib/auth.ts';
import { geoLimit, parse } from '../lib/http.ts';
import { ownArea } from '../services/areas.ts';
import { areaFor, ref } from '../services/complaints.ts';
import { reverseGeocode } from '../services/geocode.ts';
import { analytics, cityScores, groupCounts, healthScores } from '../services/stats.ts';
import { day, dayEnd, dayStart, page, parseFilters, search } from './complaints.ts';

export const general = Router();

general.get('/meta', (_req, res) => {
  res.json({
    demoMode: config.demoMode,
    samples: config.demoMode && Boolean(get("SELECT 1 FROM users WHERE email = 'citizen@demo.example' AND is_demo = 1")),
    categories: all('SELECT id, key, label, label_ur labelUr, department_id departmentId FROM categories WHERE active = 1 ORDER BY id'),
    departments: all('SELECT id, name FROM departments WHERE active = 1 ORDER BY name'),
    areas: all('SELECT id, name, name_ur nameUr, lat, lng, radius_m radiusM FROM areas ORDER BY name').map((a) => ({ ...a, city: cityFor(a.lat, a.lng)?.key ?? null })),
  });
});
const slice = z.object({
  city: z.string().refine((k) => cityByKey(k), 'Unknown city.').optional(),
  areaId: z.coerce.number().int().optional(),
  from: day.transform(dayStart).optional(),
  to: day.transform(dayEnd).optional(),
});
general.get('/analytics', (req, res) => {
  res.json(analytics(parse(slice, req.query)));
});
general.get('/cities', (_req, res) => {
  res.json({ items: cityScores() });
});
general.get('/health-scores', (_req, res) => {
  res.json({ items: healthScores() });
});

/* ---------- Reverse geocoding (OpenStreetMap Nominatim) ---------- */

general.get('/geocode/reverse', geoLimit, async (req, res) => {
  const b = parse(z.object({ lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180), lang: z.enum(['en', 'ur']).default('en') }), req.query);
  const area = areaFor(b.lat, b.lng);
  // Without an address the form says so plainly; the coordinates are still saved.
  res.json({ address: await reverseGeocode(b.lat, b.lng, b.lang), area: area ? { name: area.name, nameUr: area.name_ur } : null });
});

/* ---------- Notifications and points ---------- */

general.get('/notifications', requireAuth, (req, res) => {
  const items = all('SELECT id, complaint_id, type, body, read_at readAt, created_at createdAt FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 100', req.user!.id)
    .map(({ complaint_id, ...n }) => ({ ...n, ref: complaint_id ? ref(complaint_id) : null }));
  const unread = get<{ n: number }>('SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND read_at IS NULL', req.user!.id)!.n;
  res.json({ items, unread });
});
general.post('/notifications/read', requireAuth, (req, res) => {
  const b = parse(z.object({ id: z.number().int().optional() }), req.body);
  if (b.id) run('UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ? AND read_at IS NULL', Date.now(), b.id, req.user!.id);
  else run('UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL', Date.now(), req.user!.id);
  res.json({ ok: true });
});
const pointsTotal = (uid: number) => get<{ n: number }>('SELECT COALESCE(SUM(points),0) n FROM points WHERE user_id = ?', uid)!.n;
general.get('/contributions', requireRole('CITIZEN'), (req, res) => {
  const uid = req.user!.id;
  res.json({
    total: pointsTotal(uid),
    reports: get<{ n: number }>('SELECT COUNT(*) n FROM complaints WHERE reporter_id = ?', uid)!.n,
    confirmations: get<{ n: number }>('SELECT COUNT(*) n FROM verifications WHERE user_id = ?', uid)!.n,
    items: all('SELECT p.id, p.reason, p.points, p.created_at createdAt, p.complaint_id, c.title FROM points p JOIN complaints c ON c.id = p.complaint_id WHERE p.user_id = ? ORDER BY p.created_at DESC LIMIT 200', uid)
      .map(({ complaint_id, ...p }) => ({ ...p, ref: ref(complaint_id) })),
  });
});

/* ---------- Dashboards ---------- */

general.get('/dashboard/citizen', requireRole('CITIZEN'), (req, res) => {
  const u = req.user!;
  const own = ownArea(u);
  // The citizen's own area, or 3 km around the place they marked when it is not on the list.
  const close = (c: { area: { id: number } | null; lat: number; lng: number }) => Number(own ? distanceM(own.lat, own.lng, c.lat, c.lng) <= 3000 : Boolean(u.area_id) && c.area?.id === u.area_id);
  const nearby = search(parseFilters({}), ["c.status = 'PENDING'", 'c.reporter_id <> ?', 'c.id NOT IN (SELECT complaint_id FROM verifications WHERE user_id = ?)', 'c.id NOT IN (SELECT complaint_id FROM flags WHERE user_id = ?)'], [u.id, u.id, u.id]);
  res.json({
    counts: groupCounts('reporter_id = ?', u.id),
    points: pointsTotal(u.id),
    area: healthScores().find((a) => a.id === u.area_id) ?? null,
    awaitingYou: search(parseFilters({}), [
      "c.status IN ('AWAITING_CONFIRMATION','DISPUTED')",
      '(c.reporter_id = ? OR EXISTS (SELECT 1 FROM verifications v WHERE v.complaint_id = c.id AND v.user_id = ?))',
      'NOT EXISTS (SELECT 1 FROM resolution_votes r WHERE r.complaint_id = c.id AND r.round = c.resolution_round AND r.user_id = ?)',
    ], [u.id, u.id, u.id]),
    // Reports near home first.
    needsConfirmation: nearby.sort((a, b) => close(b) - close(a)).slice(0, 4),
    activity: all(`SELECT e.id, e.type, e.note, e.to_status "to", e.created_at createdAt, c.id cid, c.title FROM events e JOIN complaints c ON c.id = e.complaint_id
      WHERE c.reporter_id = ? AND e.type <> 'FLAGGED' ORDER BY e.created_at DESC, e.id DESC LIMIT 7`, u.id).map(({ cid, ...e }) => ({ ...e, ref: ref(cid) })),
  });
});

const isClosed = (s: Status) => CLOSED.includes(s);
general.get('/dashboard/officer', requireRole('OFFICER'), (req, res) => {
  const u = req.user!;
  const rows = search(parseFilters({ sort: 'priority' }), ['c.department_id = ?'], [u.department_id!]);
  const review = rows.filter((r) => r.status === 'PENDING' || r.status === 'VERIFIED');
  const mine = analytics({ departmentId: u.department_id! });
  const working = rows.filter((r) => ['ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED', 'DISPUTED'].includes(r.status));
  res.json({
    department: get('SELECT id, name FROM departments WHERE id = ?', u.department_id!),
    stats: {
      review: review.length, working: working.length,
      awaiting: rows.filter((r) => r.status === 'AWAITING_CONFIRMATION').length,
      completed: rows.filter((r) => RESOLVED.includes(r.status)).length,
      overdue: rows.filter((r) => r.overdue).length,
      assignedToMe: get<{ n: number }>(`SELECT COUNT(*) n FROM complaints WHERE officer_id = ? AND status NOT IN ('RESOLVED','RESOLVED_UNCONFIRMED','REJECTED')`, u.id)!.n,
    },
    queue: rows.filter((r) => !isClosed(r.status) && r.status !== 'AWAITING_CONFIRMATION').slice(0, 8),
    dueSoon: rows.filter((r) => r.dueAt && !isClosed(r.status) && r.status !== 'AWAITING_CONFIRMATION' && !r.overdue && r.dueAt < Date.now() + 2 * DAY).length,
    critical: rows.filter((r) => !isClosed(r.status) && r.status !== 'AWAITING_CONFIRMATION' && r.priority.level === 'CRITICAL').length,
    recentlyResolved: rows.filter((r) => RESOLVED.includes(r.status) || r.status === 'AWAITING_CONFIRMATION').sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 5),
    performance: mine.departments[0] ?? null,
    priorities: mine.priorities,
    trend: mine.trend,
    demoRecords: mine.demoRecords,
  });
});
general.get('/officer/complaints', requireRole('OFFICER'), (req, res) => {
  const f = parse(z.object({ view: z.enum(['open', 'review', 'working', 'mine', 'awaiting', 'overdue', 'completed', 'all']).default('open') }), req.query);
  let rows = search(parseFilters({ sort: 'priority', ...req.query }), ['c.department_id = ?', ...(f.view === 'mine' ? ['c.officer_id = ?'] : [])], [req.user!.department_id!, ...(f.view === 'mine' ? [req.user!.id] : [])]);
  const keep: Record<string, (r: (typeof rows)[number]) => boolean> = {
    open: (r) => !isClosed(r.status), mine: (r) => !isClosed(r.status),
    review: (r) => r.status === 'PENDING' || r.status === 'VERIFIED',
    working: (r) => ['ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED', 'DISPUTED'].includes(r.status),
    awaiting: (r) => r.status === 'AWAITING_CONFIRMATION', overdue: (r) => r.overdue,
    completed: (r) => isClosed(r.status), all: () => true,
  };
  rows = rows.filter(keep[f.view]);
  res.json(page(rows, req.query));
});
general.get('/officer/workers', requireRole('OFFICER'), (req, res) => {
  res.json({
    items: all(`SELECT w.id, w.name, (SELECT COUNT(*) FROM complaints c WHERE c.worker_id = w.id AND c.status IN ('ASSIGNED','IN_PROGRESS')) load
      FROM workers w WHERE w.department_id = ? AND w.active = 1 ORDER BY w.name`, req.user!.department_id!),
  });
});
