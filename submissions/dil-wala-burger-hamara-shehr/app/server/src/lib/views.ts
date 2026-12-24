/** Shapes database rows for the API. Reporter identity is reduced to a first name and initial. */
import type { Request } from 'express';
import { cityFor } from '../../../shared/cities.ts';
import { CLOSED, DAY, RESOLVED, type Status } from '../../../shared/rules.ts';
import { all, get, type Row } from '../db.ts';
import { canVote, checkLedger, priorityOf, ref } from '../services/complaints.ts';

export const LIST_SQL = `SELECT c.*, k.key cat_key, k.label cat_label, k.label_ur cat_ur, d.name dept_name, a.name area_name, a.name_ur area_ur, w.name worker_name,
  (SELECT url FROM evidence e WHERE e.complaint_id = c.id AND e.kind = 'REPORT' ORDER BY e.id LIMIT 1) photo,
  (SELECT url FROM evidence e WHERE e.complaint_id = c.id AND e.kind = 'RESOLUTION' ORDER BY e.id DESC LIMIT 1) after
  FROM complaints c JOIN categories k ON k.id = c.category_id JOIN departments d ON d.id = c.department_id
  LEFT JOIN areas a ON a.id = c.area_id LEFT JOIN workers w ON w.id = c.worker_id`;

const shortName = (n: string) => {
  const [first, ...rest] = n.trim().split(/\s+/);
  return rest.length ? `${first} ${rest.at(-1)![0]}.` : first;
};

export function summary(c: Row, now = Date.now()) {
  const p = priorityOf(c, now);
  return {
    id: c.id, ref: ref(c.id), title: c.title, description: c.description,
    category: { id: c.category_id, key: c.cat_key, label: c.cat_label, labelUr: c.cat_ur },
    department: { id: c.department_id, name: c.dept_name },
    area: c.area_name ? { id: c.area_id, name: c.area_name, nameUr: c.area_ur } : null,
    city: cityFor(c.lat, c.lng)?.key ?? null,
    lat: c.lat, lng: c.lng, address: c.address, status: c.status as Status, hazard: c.hazard,
    confirmations: c.confirmations, communityVerified: Boolean(c.community_verified_at),
    priority: { score: p.score, level: p.level, override: p.override },
    worker: c.worker_name ?? null, photo: c.photo ?? null, after: c.after ?? null, isDemo: Boolean(c.is_demo),
    createdAt: c.created_at, updatedAt: c.updated_at, closedAt: c.closed_at, dueAt: c.due_at,
    // Days from the report to the finished repair, measured as in the analytics.
    repairDays: RESOLVED.includes(c.status) && c.resolution_at ? Math.round(((c.resolution_at - c.created_at) / DAY) * 10) / 10 : null,
    overdue: Boolean(c.due_at && c.due_at < now && !CLOSED.includes(c.status) && c.status !== 'AWAITING_CONFIRMATION'),
  };
}

export function detail(c: Row, user: Request['user']) {
  const now = Date.now();
  const events = all('SELECT e.*, u.name actor_name FROM events e LEFT JOIN users u ON u.id = e.actor_id WHERE e.complaint_id = ? ORDER BY e.id', c.id);
  const mine = user?.id === c.reporter_id;
  const staff = user?.role === 'ADMIN' || (user?.role === 'OFFICER' && user.department_id === c.department_id);
  const verified = user ? Boolean(get('SELECT 1 FROM verifications WHERE complaint_id = ? AND user_id = ?', c.id, user.id)) : false;
  const flagged = user ? Boolean(get('SELECT 1 FROM flags WHERE complaint_id = ? AND user_id = ?', c.id, user.id)) : false;
  const confirmable = ['PENDING', 'VERIFIED', 'ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'].includes(c.status);
  const citizen = user?.role === 'CITIZEN' && !mine;
  return {
    ...summary(c, now),
    priority: priorityOf(c, now),
    severity: c.severity, impact: c.impact, accuracyM: c.accuracy_m, locationSource: c.location_source,
    rejectReason: c.reject_reason, resolutionAt: c.resolution_at, resolutionRound: c.resolution_round, actionableAt: c.actionable_at,
    reporter: shortName(get('SELECT name FROM users WHERE id = ?', c.reporter_id)!.name),
    evidence: all('SELECT id, kind, url, round, created_at createdAt FROM evidence WHERE complaint_id = ? ORDER BY id', c.id),
    verifications: all('SELECT v.id, v.note, v.created_at createdAt, u.name FROM verifications v JOIN users u ON u.id = v.user_id WHERE v.complaint_id = ? ORDER BY v.id', c.id)
      .map((v) => ({ ...v, name: shortName(v.name) })),
    votes: all('SELECT r.id, r.vote, r.comment, r.round, r.created_at createdAt, u.name, r.user_id = ? byReporter FROM resolution_votes r JOIN users u ON u.id = r.user_id WHERE r.complaint_id = ? ORDER BY r.id', c.reporter_id, c.id)
      .map((v) => ({ ...v, name: shortName(v.name), byReporter: Boolean(v.byReporter) })),
    // A flag is an accusation, so only staff and the person who raised it can see it before it is decided.
    events: events.filter((e) => e.type !== 'FLAGGED' || staff || e.actor_id === user?.id).map((e) => ({
      id: e.id, type: e.type, from: e.from_status, to: e.to_status, note: e.note, createdAt: e.created_at, hash: e.hash.slice(0, 10),
      actor: e.actor_role === 'CITIZEN' ? (e.actor_id === c.reporter_id ? 'Reporter' : 'Citizen') : e.actor_role === 'OFFICER' ? 'Department officer' : e.actor_role === 'ADMIN' ? 'Administrator' : 'System rule',
    })),
    ledger: { intact: checkLedger(events), entries: events.length },
    duplicates: staff
      ? all('SELECT id, other_id, distance_m, status FROM duplicates WHERE complaint_id = ?', c.id).map((d) => ({ id: d.id, ref: ref(d.other_id), distanceM: Math.round(d.distance_m), status: d.status }))
      : [],
    viewer: {
      isReporter: mine, verified, flagged,
      canVerify: Boolean(citizen && confirmable && !verified && !flagged),
      canFlag: Boolean(citizen && !CLOSED.includes(c.status) && !verified && !flagged),
      canVote: canVote(user ?? null, c),
      canManage: user?.role === 'OFFICER' && user.department_id === c.department_id,
    },
  };
}
