import { cityByKey, cityFor, CITIES } from '../../../shared/cities.ts';
import {
  ACTIVE_WINDOW_DAYS, CLOSED, DAY, PRIORITIES, RESOLVED, STATUS_GROUPS, computeHealth, groupOf,
  type HealthResult, type Priority, type Status, type StatusGroup,
} from '../../../shared/rules.ts';
import { all, type Row } from '../db.ts';
import { priorityOf } from './complaints.ts';

const isClosed = (s: string) => CLOSED.includes(s as Status);
const isResolved = (s: string) => RESOLVED.includes(s as Status);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const round1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);
const isOverdue = (r: Row, now: number) => !isClosed(r.status) && r.status !== 'AWAITING_CONFIRMATION' && Boolean(r.due_at) && r.due_at < now;

/* ---------- Civic Health Score ---------- */

/** The score is compared with how the same records stood this many days earlier. */
export const TREND_DAYS = 30;

/** People who took part in the last 90 days and either live in the area or acted on a report there. */
function activeByArea(now: number): Map<number, Set<number>> {
  const since = now - ACTIVE_WINDOW_DAYS * DAY;
  const out = new Map<number, Set<number>>();
  const rows = all<{ area: number; uid: number }>(
    `SELECT area_id area, id uid FROM users WHERE role = 'CITIZEN' AND active = 1 AND area_id IS NOT NULL AND last_active_at >= ?
     UNION SELECT area_id, reporter_id FROM complaints WHERE area_id IS NOT NULL AND created_at >= ?
     UNION SELECT c.area_id, v.user_id FROM verifications v JOIN complaints c ON c.id = v.complaint_id WHERE c.area_id IS NOT NULL AND v.created_at >= ?`,
    since, since, since,
  );
  for (const r of rows) (out.get(r.area) ?? out.set(r.area, new Set()).get(r.area)!).add(r.uid);
  return out;
}

/** One formula for a neighbourhood and for a whole city: a city is simply the sum of its mapped areas. */
function healthOf(areas: Row[], complaints: Row[], active: Map<number, Set<number>>, now: number) {
  const ids = new Set(areas.map((a) => a.id));
  const rows = complaints.filter((r) => ids.has(r.area_id));
  const population = areas.length && areas.every((a) => a.population) ? areas.reduce((s, a) => s + a.population, 0) : null;
  const activeUsers = new Set(areas.flatMap((a) => [...(active.get(a.id) ?? [])])).size;
  const at = (t: number) => {
    const known = rows.filter((r) => r.createdAt <= t);
    return computeHealth({ population, activeUsers, total: known.length, unresolved: known.filter((r) => !r.closedAt || r.closedAt > t) as any[] }, t);
  };
  const health: HealthResult = at(now);
  const before = at(now - TREND_DAYS * DAY);
  return {
    population, total: rows.length, unresolved: rows.filter((r) => !isClosed(r.status)).length, health,
    // A comparison needs a few reports on record back then, or the earlier score says nothing.
    previous: before.state === 'OK' && rows.filter((r) => r.createdAt <= now - TREND_DAYS * DAY).length >= 3 ? before.score : null,
  };
}
// Rejected reports were judged not to be valid problems, so they never affect the score.
const scored = () => all("SELECT area_id, severity, impact, status, created_at createdAt, closed_at closedAt FROM complaints WHERE status <> 'REJECTED' AND area_id IS NOT NULL");

export function healthScores(now = Date.now()) {
  const rows = scored();
  const active = activeByArea(now);
  return all('SELECT * FROM areas ORDER BY name').map((a) => ({
    id: a.id as number, name: a.name as string, nameUr: a.name_ur as string, lat: a.lat as number, lng: a.lng as number, radiusM: a.radius_m as number,
    city: cityFor(a.lat, a.lng)?.key ?? null, populationSource: a.population_source as string,
    ...healthOf([a], rows, active, now),
  }));
}

export function cityScores(now = Date.now()) {
  const rows = scored();
  const active = activeByArea(now);
  const areas = all('SELECT * FROM areas');
  const complaints = all('SELECT lat, lng, status, is_demo FROM complaints').map((c) => ({ ...c, city: cityFor(c.lat, c.lng)?.key }) as Row);
  return CITIES.map((c) => {
    const mine = complaints.filter((r) => r.city === c.key);
    const mapped = areas.filter((a) => cityFor(a.lat, a.lng)?.key === c.key);
    const h = healthOf(mapped, rows, active, now);
    return {
      key: c.key, areas: mapped.length, health: h.health, previous: h.previous, population: h.population,
      total: mine.length, unresolved: mine.filter((r) => !isClosed(r.status)).length, resolved: mine.filter((r) => isResolved(r.status)).length,
      demoRecords: mine.filter((r) => r.is_demo).length,
    };
  });
}

/* ---------- Counts ---------- */

const emptyGroups = () => ({ all: 0, ...Object.fromEntries(Object.keys(STATUS_GROUPS).map((k) => [k, 0])) }) as Record<StatusGroup | 'all', number>;
export function groupCounts(where = '1=1', ...params: number[]) {
  const out = emptyGroups();
  for (const r of all(`SELECT status, COUNT(*) n FROM complaints WHERE ${where} GROUP BY status`, ...params)) {
    out[groupOf(r.status)] += r.n;
    out.all += r.n;
  }
  return out;
}

/* ---------- Trends ---------- */

const PKT = 5 * 3_600_000; // Pakistan Standard Time has no daylight saving.
const startOf = (unit: Interval, t: number) => {
  const d = new Date(t + PKT);
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), unit === 'month' ? 1 : d.getUTCDate());
  return (unit === 'week' ? day - ((d.getUTCDay() + 6) % 7) * DAY : day) - PKT;
};
const nextOf = (unit: Interval, t: number) => {
  if (unit !== 'month') return t + (unit === 'day' ? 1 : 7) * DAY;
  const d = new Date(t + PKT);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - PKT;
};
export type Interval = 'day' | 'week' | 'month';
const MOST: Record<Interval, number> = { day: 62, week: 27, month: 24 };
const USUAL: Record<Interval, number> = { day: 30, week: 12, month: 6 };

/** Reports are counted on the day they were made, fixes on the day they closed, and the backlog at the end of each step. */
function series(unit: Interval, rows: Row[], from: number | undefined, to: number) {
  let start = from ?? startOf(unit, to);
  if (from === undefined) for (let i = 1; i < USUAL[unit]; i++) start = startOf(unit, start - 1);
  const steps: number[] = [];
  for (let t = startOf(unit, start); t <= to; t = nextOf(unit, t)) steps.push(t);
  return steps.slice(-MOST[unit]).map((t) => {
    const end = Math.min(nextOf(unit, t) - 1, to);
    return {
      start: t,
      reported: rows.filter((r) => r.created_at >= t && r.created_at <= end).length,
      resolved: rows.filter((r) => isResolved(r.status) && r.closed_at >= t && r.closed_at <= end).length,
      pending: rows.filter((r) => r.created_at <= end && (!r.closed_at || r.closed_at > end)).length,
    };
  });
}

/* ---------- Analytics ---------- */

export interface Slice {
  city?: string;
  areaId?: number;
  departmentId?: number;
  /** Both ends are inclusive timestamps and apply to the day a complaint was reported. */
  from?: number;
  to?: number;
}

export function analytics(slice: Slice = {}, now = Date.now()) {
  const place = all(`SELECT c.*, k.key cat, k.label cat_label, k.label_ur cat_ur, d.name dept FROM complaints c
    JOIN categories k ON k.id = c.category_id JOIN departments d ON d.id = c.department_id`)
    .filter((r) => (!slice.areaId || r.area_id === slice.areaId) && (!slice.departmentId || r.department_id === slice.departmentId)
      && (!slice.city || cityFor(r.lat, r.lng)?.key === slice.city));
  const to = Math.min(slice.to ?? now, now);
  const rows = place.filter((r) => r.created_at >= (slice.from ?? 0) && r.created_at <= to);
  const resolved = rows.filter((r) => isResolved(r.status));
  const days = (r: Row) => (r.resolution_at - r.created_at) / DAY;
  const timed = resolved.filter((r) => r.due_at && r.actionable_at);
  const onTime = (r: Row) => r.resolution_at <= r.due_at;

  const departments = all('SELECT id, name FROM departments WHERE active = 1 ORDER BY name')
    .filter((d) => !slice.departmentId || d.id === slice.departmentId)
    .map((d) => {
      const mine = rows.filter((r) => r.department_id === d.id);
      const done = mine.filter((r) => isResolved(r.status));
      const measured = timed.filter((r) => r.department_id === d.id);
      return {
        id: d.id as number, name: d.name as string, total: mine.length, resolved: done.length,
        open: mine.filter((r) => !isClosed(r.status)).length,
        overdue: mine.filter((r) => isOverdue(r, now)).length,
        onTime: measured.filter(onTime).length, late: measured.filter((r) => !onTime(r)).length,
        onTimePct: measured.length ? Math.round((measured.filter(onTime).length / measured.length) * 100) : null,
        avgDays: round1(avg(done.map(days))),
        // Both run from the moment the department became responsible, so they can be compared directly.
        takenDays: round1(avg(measured.map((r) => (r.resolution_at - r.actionable_at) / DAY))),
        allowedDays: round1(avg(measured.map((r) => (r.due_at - r.actionable_at) / DAY))),
      };
    });

  const categories = all('SELECT * FROM categories')
    .map((k) => {
      const mine = rows.filter((r) => r.category_id === k.id);
      return { key: k.key as string, label: k.label as string, labelUr: k.label_ur as string, count: mine.length, open: mine.filter((r) => !isClosed(r.status)).length };
    })
    .filter((k) => k.count).sort((a, b) => b.count - a.count);

  const levels = new Map<Priority, { open: number; closed: number }>(PRIORITIES.map((p) => [p, { open: 0, closed: 0 }]));
  const groups = emptyGroups();
  for (const r of rows) {
    levels.get(priorityOf(r, now).level)![isClosed(r.status) ? 'closed' : 'open']++;
    groups[groupOf(r.status)]++;
    groups.all++;
  }
  const cities = cityScores(now);

  return {
    generatedAt: now, slice: { ...slice, to: slice.to ?? null, from: slice.from ?? null }, trendDays: TREND_DAYS,
    demoRecords: rows.filter((r) => r.is_demo).length,
    totals: {
      total: rows.length,
      pending: groups.pending,
      verified: rows.filter((r) => r.community_verified_at).length,
      open: rows.filter((r) => !isClosed(r.status)).length,
      overdue: rows.filter((r) => isOverdue(r, now)).length,
      resolved: resolved.length,
      confirmed: rows.filter((r) => r.status === 'RESOLVED').length,
      rejected: groups.rejected,
      avgResolutionDays: round1(avg(resolved.map(days))),
      onTimePct: timed.length ? Math.round((timed.filter(onTime).length / timed.length) * 100) : null,
    },
    groups, departments, categories,
    priorities: PRIORITIES.map((level) => ({ level, ...levels.get(level)! })),
    verification: {
      reported: rows.length,
      confirmedOnce: rows.filter((r) => r.confirmations > 0).length,
      verified: rows.filter((r) => r.community_verified_at).length,
      rejected: groups.rejected,
      confirmations: rows.reduce((s, r) => s + r.confirmations, 0),
    },
    trend: { day: series('day', place, slice.from, to), week: series('week', place, slice.from, to), month: series('month', place, slice.from, to) },
    areas: healthScores(now).filter((a) => (!slice.city || a.city === slice.city) && (!slice.areaId || a.id === slice.areaId)),
    city: cityByKey(slice.city) ? cities.find((c) => c.key === slice.city)! : null,
    cities,
  };
}
export type Analytics = ReturnType<typeof analytics>;
