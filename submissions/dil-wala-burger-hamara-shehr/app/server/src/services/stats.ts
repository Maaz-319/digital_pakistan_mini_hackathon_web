import { ACTIVE_WINDOW_DAYS, CLOSED, DAY, RESOLVED, STATUS_GROUPS, computeHealth, groupOf, type Status, type StatusGroup } from '../../../shared/rules.ts';
import { all, get } from '../db.ts';

const isClosed = (s: string) => CLOSED.includes(s as Status);
const isResolved = (s: string) => RESOLVED.includes(s as Status);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const round1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);

/** People who took part in the last 90 days and either live in the area or acted on a report there. */
const activeUsers = (areaId: number, now: number) => {
  const since = now - ACTIVE_WINDOW_DAYS * DAY;
  return get<{ n: number }>(
    `SELECT COUNT(*) n FROM (
       SELECT id FROM users WHERE role = 'CITIZEN' AND active = 1 AND area_id = ? AND last_active_at >= ?
       UNION SELECT reporter_id FROM complaints WHERE area_id = ? AND created_at >= ?
       UNION SELECT v.user_id FROM verifications v JOIN complaints c ON c.id = v.complaint_id WHERE c.area_id = ? AND v.created_at >= ?
     )`,
    areaId, since, areaId, since, areaId, since,
  )!.n;
};

export function healthScores(now = Date.now()) {
  return all('SELECT * FROM areas ORDER BY name').map((a) => {
    // Rejected reports were judged not to be valid problems, so they never affect the score.
    const rows = all("SELECT severity, impact, status, created_at createdAt FROM complaints WHERE area_id = ? AND status <> 'REJECTED'", a.id);
    const unresolved = rows.filter((r) => !isClosed(r.status)) as any[];
    return {
      id: a.id, name: a.name, nameUr: a.name_ur, lat: a.lat, lng: a.lng, radiusM: a.radius_m,
      population: a.population, populationSource: a.population_source, total: rows.length, unresolved: unresolved.length,
      health: computeHealth({ population: a.population, activeUsers: activeUsers(a.id, now), total: rows.length, unresolved }, now),
    };
  });
}

export function groupCounts(where = '1=1', ...params: number[]): Record<StatusGroup | 'all', number> {
  const out = { all: 0, ...Object.fromEntries(Object.keys(STATUS_GROUPS).map((k) => [k, 0])) } as Record<StatusGroup | 'all', number>;
  for (const r of all(`SELECT status, COUNT(*) n FROM complaints WHERE ${where} GROUP BY status`, ...params)) {
    out[groupOf(r.status)] += r.n;
    out.all += r.n;
  }
  return out;
}

const monthKey = (t: number) => {
  const d = new Date(t + 5 * 3_600_000); // Pakistan Standard Time
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

export function analytics(now = Date.now()) {
  const rows = all(`SELECT c.*, k.key cat, k.label cat_label, k.label_ur cat_ur, d.name dept FROM complaints c
    JOIN categories k ON k.id = c.category_id JOIN departments d ON d.id = c.department_id`);
  const resolved = rows.filter((r) => isResolved(r.status));
  const days = (r: any) => (r.resolution_at - r.created_at) / DAY;

  const departments = all('SELECT id, name FROM departments WHERE active = 1 ORDER BY name').map((d) => {
    const mine = rows.filter((r) => r.department_id === d.id);
    const done = mine.filter((r) => isResolved(r.status));
    const timed = done.filter((r) => r.due_at);
    return {
      id: d.id, name: d.name, total: mine.length, resolved: done.length,
      open: mine.filter((r) => !isClosed(r.status)).length,
      overdue: mine.filter((r) => !isClosed(r.status) && r.status !== 'AWAITING_CONFIRMATION' && r.due_at && r.due_at < now).length,
      onTimePct: timed.length ? Math.round((timed.filter((r) => r.resolution_at <= r.due_at).length / timed.length) * 100) : null,
      avgDays: round1(avg(done.map(days))),
    };
  });

  const categories = all('SELECT * FROM categories').map((k) => ({ key: k.key, label: k.label, labelUr: k.label_ur, count: rows.filter((r) => r.category_id === k.id).length }))
    .filter((k) => k.count).sort((a, b) => b.count - a.count);

  const months: string[] = [];
  const first = new Date(now + 5 * 3_600_000);
  for (let i = 5; i >= 0; i--) months.push(monthKey(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() - i, 1)));
  const monthly = months.map((m) => ({
    month: m,
    reported: rows.filter((r) => monthKey(r.created_at) === m).length,
    resolved: resolved.filter((r) => monthKey(r.closed_at) === m).length,
  }));

  return {
    generatedAt: now,
    demoRecords: rows.filter((r) => r.is_demo).length,
    totals: {
      total: rows.length,
      pending: rows.filter((r) => r.status === 'PENDING').length,
      verified: rows.filter((r) => r.community_verified_at).length,
      open: rows.filter((r) => !isClosed(r.status)).length,
      resolved: resolved.length,
      confirmed: rows.filter((r) => r.status === 'RESOLVED').length,
      rejected: rows.filter((r) => r.status === 'REJECTED').length,
      avgResolutionDays: round1(avg(resolved.map(days))),
    },
    groups: groupCounts(),
    departments, categories, monthly,
    areas: healthScores(now),
  };
}
