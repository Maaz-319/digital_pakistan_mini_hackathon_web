import { Router } from 'express';
import { z } from 'zod';
import { cityByKey } from '../../../shared/cities.ts';
import { HAZARDS, PRIORITIES, STATUSES, STATUS_GROUPS, inPakistan, type StatusGroup } from '../../../shared/rules.ts';
import { all } from '../db.ts';
import { requireAuth, requireRole } from '../lib/auth.ts';
import { bad } from '../lib/errors.ts';
import { id, optionalText, paging, parse, text, upload, withPhotos, writeLimit } from '../lib/http.ts';
import { LIST_SQL, detail, summary } from '../lib/views.ts';
import * as svc from '../services/complaints.ts';
import { fillAddress } from '../services/geocode.ts';

export const complaints = Router();
complaints.use(writeLimit);

/** Calendar days in Pakistan Standard Time, as YYYY-MM-DD. */
export const day = z.iso.date('Use a date like 2026-12-01.');
export const dayStart = (d: string) => Date.parse(`${d}T00:00:00+05:00`);
export const dayEnd = (d: string) => Date.parse(`${d}T23:59:59.999+05:00`);

const filters = z.object({
  q: z.string().trim().max(80).default(''),
  category: z.string().max(200).default(''),
  group: z.enum(Object.keys(STATUS_GROUPS) as [StatusGroup, ...StatusGroup[]]).optional(),
  priority: z.enum(PRIORITIES).optional(),
  areaId: z.coerce.number().int().optional(),
  departmentId: z.coerce.number().int().optional(),
  city: z.string().refine((k) => cityByKey(k), 'Unknown city.').optional(),
  verified: z.enum(['yes', 'no']).optional(),
  from: day.optional(),
  to: day.optional(),
  sort: z.enum(['newest', 'priority', 'due', 'id', 'title', 'category', 'location', 'date', 'status', 'department', 'confirmations', 'closed']).default('newest'),
  dir: z.enum(['asc', 'desc']).optional(),
});
export type Filters = z.infer<typeof filters>;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

type Item = ReturnType<typeof summary>;
const words = (pick: (r: Item) => string) => (a: Item, b: Item) => pick(a).localeCompare(pick(b));
/** Each comparison, and the direction it already runs in. */
const SORTS: Record<z.infer<typeof filters>['sort'], [(a: Item, b: Item) => number, 'asc' | 'desc']> = {
  newest: [(a, b) => b.createdAt - a.createdAt, 'desc'],
  date: [(a, b) => b.createdAt - a.createdAt, 'desc'],
  priority: [(a, b) => Number(b.priority.override) - Number(a.priority.override) || b.priority.score - a.priority.score, 'desc'],
  due: [(a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity) || 0, 'asc'],
  id: [(a, b) => a.id - b.id, 'asc'],
  title: [words((r) => r.title), 'asc'],
  category: [words((r) => r.category.label), 'asc'],
  location: [words((r) => r.area?.name ?? (r.address || '~')), 'asc'],
  status: [(a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status), 'asc'],
  department: [words((r) => r.department.name), 'asc'],
  confirmations: [(a, b) => b.confirmations - a.confirmations, 'desc'],
  closed: [(a, b) => (b.closedAt ?? 0) - (a.closedAt ?? 0), 'desc'],
};

/** Priority includes age, so it is calculated on read and filtered here rather than in SQL. */
export function search(f: Filters, where: string[] = [], params: (string | number)[] = []) {
  const w = [...where];
  const p = [...params];
  if (f.q) {
    w.push(`(c.title LIKE ? ESCAPE '\\' OR c.description LIKE ? ESCAPE '\\' OR c.address LIKE ? ESCAPE '\\' OR a.name LIKE ? ESCAPE '\\' OR 'HS-' || c.id = ? OR CAST(c.id AS TEXT) = ?)`);
    const like = `%${escapeLike(f.q)}%`;
    p.push(like, like, like, like, f.q.toUpperCase(), f.q);
  }
  if (f.category) {
    const keys = f.category.split(',').filter(Boolean).slice(0, 30);
    w.push(`k.key IN (${keys.map(() => '?').join(',')})`);
    p.push(...keys);
  }
  if (f.group) {
    w.push(`c.status IN (${STATUS_GROUPS[f.group].map(() => '?').join(',')})`);
    p.push(...STATUS_GROUPS[f.group]);
  }
  if (f.areaId) {
    w.push('c.area_id = ?');
    p.push(f.areaId);
  }
  if (f.departmentId) {
    w.push('c.department_id = ?');
    p.push(f.departmentId);
  }
  if (f.verified) w.push(`c.community_verified_at IS ${f.verified === 'yes' ? 'NOT ' : ''}NULL`);
  if (f.from) {
    w.push('c.created_at >= ?');
    p.push(dayStart(f.from));
  }
  if (f.to) {
    w.push('c.created_at <= ?');
    p.push(dayEnd(f.to));
  }
  const now = Date.now();
  let rows = all(`${LIST_SQL} ${w.length ? `WHERE ${w.join(' AND ')}` : ''} ORDER BY c.created_at DESC, c.id DESC`, ...p).map((c) => summary(c, now));
  if (f.priority) rows = rows.filter((r) => r.priority.level === f.priority);
  if (f.city) rows = rows.filter((r) => r.city === f.city);
  // Rows arrive newest first and sorting is stable, so ties stay in that order.
  const [compare, usual] = SORTS[f.sort];
  if (f.sort !== 'newest' || f.dir === 'asc') rows.sort((a, b) => (f.dir && f.dir !== usual ? -compare(a, b) : compare(a, b)));
  return rows;
}
export const page = <T>(rows: T[], q: unknown) => {
  const { page, pageSize } = parse(paging, q);
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize };
};
export const parseFilters = (q: unknown) => parse(filters, q);

complaints.get('/', (req, res) => {
  res.json(page(search(parseFilters(req.query)), req.query));
});

/** Everything the map needs in one response. Descriptions are shortened to a line for the marker card. */
complaints.get('/map', (req, res) => {
  const rows = search(parseFilters(req.query)).slice(0, 2000).map(({ description, department, worker, updatedAt, dueAt, after, closedAt, ...r }) => ({
    ...r, excerpt: description.length > 110 ? `${description.slice(0, 109).trimEnd()}…` : description,
  }));
  res.json({ items: rows });
});

complaints.get('/mine', requireAuth, (req, res) => {
  res.json(page(search(parseFilters(req.query), ['c.reporter_id = ?'], [req.user!.id]), req.query));
});

const point = z.object({
  lat: z.coerce.number({ error: 'Location is required.' }).min(-90).max(90),
  lng: z.coerce.number({ error: 'Location is required.' }).min(-180).max(180),
});

complaints.get('/nearby-duplicates', (req, res) => {
  const b = parse(point.extend({ categoryId: id('Category') }), req.query);
  const items = svc.findNearbyDuplicates(b.categoryId, b.lat, b.lng).map((c) => ({
    ref: svc.ref(c.id), title: c.title, status: c.status, confirmations: c.confirmations, distanceM: Math.round(c.distance_m), mine: c.reporter_id === req.user?.id,
  }));
  res.json({ items });
});

complaints.post('/', requireRole('CITIZEN'), upload, (req, res) => {
  const b = parse(
    point.extend({
      title: text(8, 120, 'Title'),
      description: text(15, 2000, 'Description'),
      categoryId: id('Category'),
      accuracy: z.coerce.number().min(0).max(10_000_000).optional(),
      locationSource: z.enum(['GPS', 'MANUAL'], { error: 'Location is required.' }),
      address: optionalText(300),
      severity: z.coerce.number({ error: 'Choose how serious it is.' }).int().min(1).max(4),
      impact: z.coerce.number({ error: 'Choose who is affected.' }).int().min(1).max(4),
      hazard: z.enum(HAZARDS.map((h) => h.value) as [string, ...string[]]).optional(),
      clientKey: z.uuid().optional(),
    }),
    req.body,
  );
  if (!inPakistan(b.lat, b.lng)) throw bad('This location is outside Pakistan. Please check it and try again.', { location: 'Outside Pakistan.' });
  if (!(req.files as unknown[])?.length) throw bad('Add at least one photo.', { photos: 'Add at least one photo.' });
  const out = withPhotos(req, (photos) =>
    svc.createComplaint(req.user!, { ...b, accuracy: b.locationSource === 'GPS' ? (b.accuracy ?? null) : null, hazard: b.hazard ?? null, photos }),
  );
  if (!b.address && !out.replay) void fillAddress(out.id, b.lat, b.lng);
  res.status(out.replay ? 200 : 201).json({ ref: svc.ref(out.id), id: out.id });
});

const one = (r: string, user: any) => {
  const row = all(`${LIST_SQL} WHERE c.id = ?`, svc.parseRef(r))[0] ?? svc.load(svc.parseRef(r));
  return detail(row, user);
};
complaints.get('/:ref', (req, res) => {
  res.json(one(req.params.ref, req.user));
});

complaints.post('/:ref/verify', requireRole('CITIZEN'), upload, (req, res) => {
  const b = parse(z.object({ note: optionalText(500) }), req.body);
  withPhotos(req, (photos) => svc.verify(req.user!, svc.parseRef(String(req.params.ref)), b.note, photos));
  res.json(one(String(req.params.ref), req.user));
});
complaints.post('/:ref/flag', requireRole('CITIZEN'), (req, res) => {
  const b = parse(z.object({ reason: text(10, 500, 'Reason') }), req.body);
  svc.flag(req.user!, svc.parseRef(String(req.params.ref)), b.reason);
  res.json(one(String(req.params.ref), req.user));
});
complaints.post('/:ref/resolution-vote', requireRole('CITIZEN'), upload, (req, res) => {
  const b = parse(z.object({ vote: z.enum(['CONFIRM', 'REJECT']), comment: optionalText(500) }), req.body);
  withPhotos(req, (photos) => svc.voteResolution(req.user!, svc.parseRef(String(req.params.ref)), b.vote, b.comment, photos));
  res.json(one(String(req.params.ref), req.user));
});

/* Officer actions. The service layer also checks the department and the current status. */
const officer = requireRole('OFFICER');
const act = (fn: (req: any, cid: number) => void) => (req: any, res: any) => {
  fn(req, svc.parseRef(req.params.ref));
  res.json(one(req.params.ref, req.user));
};
complaints.post('/:ref/accept', officer, act((req, c) => svc.accept(req.user, c, parse(z.object({ note: optionalText(500) }), req.body).note)));
complaints.post('/:ref/reject', officer, act((req, c) => svc.reject(req.user, c, parse(z.object({ reason: text(10, 500, 'Reason') }), req.body).reason)));
complaints.post('/:ref/assign', officer, act((req, c) => svc.assign(req.user, c, parse(z.object({ workerId: id('Field team') }), req.body).workerId)));
complaints.post('/:ref/deadline', officer, act((req, c) => {
  const b = parse(z.object({ dueAt: z.coerce.number({ error: 'Choose a date.' }).int(), reason: text(5, 300, 'Reason') }), req.body);
  svc.setDeadline(req.user, c, b.dueAt, b.reason);
}));
complaints.post('/:ref/progress', officer, upload, act((req, c) => {
  const b = parse(z.object({ note: text(5, 500, 'Progress note') }), req.body);
  withPhotos(req, (photos) => svc.progress(req.user, c, b.note, photos));
}));
complaints.post('/:ref/resolve', officer, upload, act((req, c) => {
  const b = parse(z.object({ note: text(5, 500, 'Description of the work') }), req.body);
  withPhotos(req, (photos) => svc.submitResolution(req.user, c, b.note, photos));
}));
complaints.post('/:ref/duplicates/:dupId', requireRole('OFFICER', 'ADMIN'), act((req) => {
  const b = parse(z.object({ decision: z.enum(['CONFIRMED', 'DISMISSED']) }), req.body);
  svc.decideDuplicate(req.user, Number(req.params.dupId), b.decision);
}));
