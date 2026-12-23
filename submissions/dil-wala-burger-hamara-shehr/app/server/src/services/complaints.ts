/**
 * Every change to a complaint happens here. Routes only parse input, and the demo seed calls
 * the same functions, so there is one set of rules and one append-only ledger.
 */
import { createHash } from 'node:crypto';
import {
  CLOSED, CONFIRMATION_WINDOW_DAYS, DAY, DUPLICATE_RADIUS_M, HOUR, POINTS, REJECTIONS_TO_REOPEN, SLA_HOURS, STATUS_LABEL,
  VERIFICATIONS_NEEDED, computePriority, distanceM, type Role, type Status,
} from '../../../shared/rules.ts';
import { all, get, insert, run, tx, type Row } from '../db.ts';
import { bad, conflict, forbidden, notFound } from '../lib/errors.ts';

export interface Actor {
  id: number;
  role: Role;
  department_id: number | null;
}
export const ref = (id: number) => `HS-${id}`;
export const parseRef = (r: string): number => {
  const m = /^(?:HS-)?(\d{1,9})$/i.exec(r.trim());
  if (!m) throw notFound('That tracking ID is not valid. It should look like HS-1024.');
  return Number(m[1]);
};
export function load(id: number): Row {
  const c = get('SELECT * FROM complaints WHERE id = ?', id);
  if (!c) throw notFound(`No complaint found with ID ${ref(id)}.`);
  return c;
}
export const priorityOf = (c: Row, now = Date.now()) =>
  computePriority(
    { severity: c.severity, impact: c.impact, confirmations: c.confirmations, createdAt: c.created_at, hazard: c.hazard, closedAt: c.closed_at },
    now,
  );

/* ---------- Ledger, notifications, points ---------- */

const hashEvent = (e: Row, prev: string) =>
  createHash('sha256')
    .update(JSON.stringify([prev, e.complaint_id, e.actor_id, e.actor_role, e.type, e.from_status, e.to_status, e.note, e.created_at]))
    .digest('hex');

function record(id: number, actor: Actor | null, type: string, from: Status | null, to: Status | null, note: string, at: number) {
  const prev = get<{ hash: string }>('SELECT hash FROM events WHERE complaint_id = ? ORDER BY id DESC LIMIT 1', id)?.hash ?? 'GENESIS';
  const e = { complaint_id: id, actor_id: actor?.id ?? null, actor_role: actor?.role ?? 'SYSTEM', type, from_status: from, to_status: to, note, created_at: at };
  insert('events', { ...e, prev_hash: prev, hash: hashEvent(e, prev) });
}

/** Recomputes the hash chain. Any edited, removed or reordered entry breaks it. */
export function checkLedger(events: Row[]): boolean {
  let prev = 'GENESIS';
  for (const e of events) {
    if (e.prev_hash !== prev || e.hash !== hashEvent(e, prev)) return false;
    prev = e.hash;
  }
  return events.length > 0;
}

const notify = (userId: number, complaintId: number, type: string, body: string, at: number) =>
  insert('notifications', { user_id: userId, complaint_id: complaintId, type, body, created_at: at });

function notifyDepartment(c: Row, type: string, body: string, at: number) {
  for (const o of all("SELECT id FROM users WHERE role = 'OFFICER' AND active = 1 AND department_id = ?", c.department_id)) notify(o.id, c.id, type, body, at);
}
const verifierIds = (id: number) => all('SELECT user_id FROM verifications WHERE complaint_id = ?', id).map((v) => v.user_id as number);

/** Points are paid once per person per report, and only after the report is verified. */
function awardPoints(c: Row, at: number) {
  const give = (user: number, reason: keyof typeof POINTS) =>
    run('INSERT OR IGNORE INTO points (user_id, complaint_id, reason, points, created_at) VALUES (?,?,?,?,?)', user, c.id, reason, POINTS[reason], at);
  give(c.reporter_id, 'REPORT_VERIFIED');
  for (const v of verifierIds(c.id)) give(v, 'HELPED_VERIFY');
}

function setStatus(c: Row, to: Status, at: number, extra: Record<string, string | number | null> = {}) {
  const set = { status: to, updated_at: at, ...extra };
  run(`UPDATE complaints SET ${Object.keys(set).map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, ...Object.values(set), c.id);
  Object.assign(c, set);
}

/** Starts the deadline clock once a complaint is something a department must act on. */
function startClock(c: Row, at: number): Record<string, number> {
  if (c.actionable_at) return {};
  const level = priorityOf(c, at).level;
  return { actionable_at: at, due_at: at + SLA_HOURS[level] * HOUR };
}

function addEvidence(id: number, userId: number, kind: string, urls: string[], at: number, round = 0) {
  for (const url of urls) insert('evidence', { complaint_id: id, user_id: userId, kind, url, round, created_at: at });
}

/* ---------- Reporting ---------- */

export function areaFor(lat: number, lng: number): Row | undefined {
  return all('SELECT * FROM areas')
    .map((a) => ({ ...a, d: distanceM(lat, lng, a.lat, a.lng) }) as Row)
    .filter((a) => a.d <= a.radius_m)
    .sort((a, b) => a.d - b.d)[0];
}

export function findNearbyDuplicates(categoryId: number, lat: number, lng: number, excludeId = 0): Row[] {
  const pad = DUPLICATE_RADIUS_M / 90_000;
  return all(
    `SELECT * FROM complaints WHERE category_id = ? AND id <> ? AND lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?
     AND status NOT IN (${CLOSED.map((s) => `'${s}'`).join(',')})`,
    categoryId, excludeId, lat - pad, lat + pad, lng - pad, lng + pad,
  )
    .map((c) => ({ ...c, distance_m: distanceM(lat, lng, c.lat, c.lng) }) as Row)
    .filter((c) => c.distance_m <= DUPLICATE_RADIUS_M)
    .sort((a, b) => a.distance_m - b.distance_m);
}

export interface NewComplaint {
  title: string; description: string; categoryId: number; lat: number; lng: number; accuracy: number | null;
  locationSource: 'GPS' | 'MANUAL' | 'DEMO'; address: string; severity: number; impact: number; hazard: string | null;
  photos: string[]; isDemo?: boolean; clientKey?: string | null;
}

export function createComplaint(actor: Actor, n: NewComplaint, at = Date.now()): { id: number; replay: boolean } {
  if (actor.role !== 'CITIZEN') throw forbidden('Only citizen accounts can submit reports.');
  return tx(() => {
    if (n.clientKey) {
      const seen = get('SELECT id, reporter_id FROM complaints WHERE client_key = ?', n.clientKey);
      if (seen && seen.reporter_id === actor.id) return { id: seen.id, replay: true };
      if (seen) throw conflict('This report was already submitted.');
    }
    const cat = get('SELECT * FROM categories WHERE id = ? AND active = 1', n.categoryId);
    if (!cat) throw bad('Please choose a category.', { categoryId: 'Please choose a category.' });
    const id = insert('complaints', {
      title: n.title, description: n.description, category_id: cat.id, department_id: cat.department_id, reporter_id: actor.id,
      area_id: areaFor(n.lat, n.lng)?.id ?? null, lat: n.lat, lng: n.lng, accuracy_m: n.accuracy, location_source: n.locationSource,
      address: n.address, severity: n.severity, impact: n.impact, hazard: n.hazard, status: 'PENDING', is_demo: n.isDemo ? 1 : 0,
      client_key: n.clientKey ?? null, created_at: at, updated_at: at,
    });
    const c = load(id);
    addEvidence(id, actor.id, 'REPORT', n.photos, at);
    record(id, actor, 'SUBMITTED', null, 'PENDING', '', at);
    notify(actor.id, id, 'SUBMITTED', `Your report ${ref(id)} was submitted. Neighbours can now confirm it.`, at);
    if (n.hazard) {
      setStatus(c, 'PENDING', at, startClock(c, at));
      record(id, null, 'SAFETY_ESCALATION', null, null, 'Safety hazard: sent straight to the department without waiting for confirmations.', at);
      notifyDepartment(c, 'SAFETY', `Safety hazard reported: ${ref(id)}. Target 24 hours.`, at);
    }
    for (const d of findNearbyDuplicates(cat.id, n.lat, n.lng, id)) insert('duplicates', { complaint_id: id, other_id: d.id, distance_m: d.distance_m });
    return { id, replay: false };
  });
}

/* ---------- Community ---------- */

const CONFIRMABLE: Status[] = ['PENDING', 'VERIFIED', 'ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'];

export function verify(actor: Actor, id: number, note: string, photos: string[], at = Date.now()) {
  tx(() => {
    const c = load(id);
    if (actor.role !== 'CITIZEN') throw forbidden('Only citizen accounts can confirm reports.');
    if (c.reporter_id === actor.id) throw forbidden('You cannot confirm your own report.');
    if (!CONFIRMABLE.includes(c.status)) throw conflict('This report is no longer open for confirmation.');
    if (get('SELECT 1 FROM verifications WHERE complaint_id = ? AND user_id = ?', id, actor.id)) throw conflict('You have already confirmed this report.');
    if (get('SELECT 1 FROM flags WHERE complaint_id = ? AND user_id = ?', id, actor.id)) throw conflict('You flagged this report, so you cannot also confirm it.');
    insert('verifications', { complaint_id: id, user_id: actor.id, note, created_at: at });
    addEvidence(id, actor.id, 'SUPPORT', photos, at);
    const confirmations = c.confirmations + 1;
    setStatus(c, c.status, at, { confirmations });
    record(id, actor, 'CONFIRMED_BY_CITIZEN', null, null, note, at);

    if (confirmations >= VERIFICATIONS_NEEDED && !c.community_verified_at) {
      const from = c.status as Status;
      const to = from === 'PENDING' ? 'VERIFIED' : from;
      setStatus(c, to, at, { community_verified_at: at, ...startClock(c, at) });
      record(id, null, 'COMMUNITY_VERIFIED', from, to, `${VERIFICATIONS_NEEDED} independent confirmations`, at);
      notify(c.reporter_id, id, 'VERIFIED', `${ref(id)} is now community verified.`, at);
      if (from === 'PENDING') notifyDepartment(c, 'VERIFIED', `${ref(id)} was verified by the community and needs review.`, at);
    } else notify(c.reporter_id, id, 'CONFIRMATION', `A neighbour confirmed ${ref(id)} (${confirmations} of ${VERIFICATIONS_NEEDED}).`, at);
    // Later confirmations on an already verified report earn the same reward.
    if (c.community_verified_at || c.officer_id) awardPoints(c, at);
  });
}

export function flag(actor: Actor, id: number, reason: string, at = Date.now()) {
  tx(() => {
    const c = load(id);
    if (actor.role !== 'CITIZEN') throw forbidden('Only citizen accounts can flag reports.');
    if (c.reporter_id === actor.id) throw forbidden('You cannot flag your own report.');
    if (CLOSED.includes(c.status)) throw conflict('This report is already closed.');
    if (get('SELECT 1 FROM verifications WHERE complaint_id = ? AND user_id = ?', id, actor.id)) throw conflict('You confirmed this report, so you cannot also flag it.');
    if (get('SELECT 1 FROM flags WHERE complaint_id = ? AND user_id = ?', id, actor.id)) throw conflict('You have already flagged this report.');
    insert('flags', { complaint_id: id, user_id: actor.id, reason, created_at: at });
    record(id, actor, 'FLAGGED', null, null, reason, at);
  });
}

/* ---------- Officer actions ---------- */

function officerCase(actor: Actor, id: number, allowed: Status[], action: string): Row {
  const c = load(id);
  if (actor.role !== 'OFFICER') throw forbidden('Only department officers can do this.');
  if (c.department_id !== actor.department_id) throw forbidden('This complaint belongs to another department.');
  if (!allowed.includes(c.status)) throw conflict(`You cannot ${action} a complaint that is "${STATUS_LABEL[c.status as Status]}".`);
  return c;
}

export function accept(actor: Actor, id: number, note: string, at = Date.now()) {
  tx(() => {
    const c = officerCase(actor, id, ['PENDING', 'VERIFIED'], 'accept');
    const from = c.status;
    setStatus(c, 'ACCEPTED', at, { officer_id: actor.id, ...startClock(c, at) });
    record(id, actor, 'ACCEPTED', from, 'ACCEPTED', note, at);
    awardPoints(c, at);
    notify(c.reporter_id, id, 'ACCEPTED', `${ref(id)} was accepted by the department.`, at);
  });
}

export function reject(actor: Actor, id: number, reason: string, at = Date.now()) {
  tx(() => {
    const c = officerCase(actor, id, ['PENDING', 'VERIFIED', 'ACCEPTED'], 'reject');
    const from = c.status;
    setStatus(c, 'REJECTED', at, { officer_id: actor.id, reject_reason: reason, closed_at: at });
    record(id, actor, 'REJECTED', from, 'REJECTED', reason, at);
    notify(c.reporter_id, id, 'REJECTED', `${ref(id)} was rejected: ${reason}`, at);
  });
}

export function assign(actor: Actor, id: number, workerId: number, at = Date.now()) {
  tx(() => {
    const c = officerCase(actor, id, ['ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'], 'assign');
    const w = get('SELECT * FROM workers WHERE id = ? AND department_id = ? AND active = 1', workerId, c.department_id);
    if (!w) throw bad('Choose a field team from your department.', { workerId: 'Choose a field team.' });
    if (c.worker_id === w.id && c.status !== 'REOPENED') throw conflict('This team is already assigned.');
    const from = c.status as Status;
    const to = from === 'IN_PROGRESS' ? from : 'ASSIGNED';
    setStatus(c, to, at, { worker_id: w.id });
    record(id, actor, 'ASSIGNED', from, to, w.name, at);
    notify(c.reporter_id, id, 'ASSIGNED', `${ref(id)} was assigned to ${w.name}.`, at);
  });
}

export function progress(actor: Actor, id: number, note: string, photos: string[], at = Date.now()) {
  tx(() => {
    const c = officerCase(actor, id, ['ASSIGNED', 'IN_PROGRESS'], 'add progress to');
    const from = c.status;
    setStatus(c, 'IN_PROGRESS', at);
    addEvidence(id, actor.id, 'PROGRESS', photos, at, c.resolution_round);
    record(id, actor, from === 'IN_PROGRESS' ? 'PROGRESS_NOTE' : 'WORK_STARTED', from, 'IN_PROGRESS', note, at);
    notify(c.reporter_id, id, 'STATUS', `Progress on ${ref(id)}: ${note}`, at);
  });
}

export function setDeadline(actor: Actor, id: number, dueAt: number, reason: string, at = Date.now()) {
  tx(() => {
    const c = officerCase(actor, id, ['ACCEPTED', 'ASSIGNED', 'IN_PROGRESS', 'REOPENED'], 'change the deadline of');
    if (dueAt <= at) throw bad('The deadline must be in the future.', { dueAt: 'Choose a future date.' });
    if (dueAt > at + 180 * DAY) throw bad('The deadline must be within 6 months.', { dueAt: 'Choose a date within 6 months.' });
    const d = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
    record(id, actor, 'DEADLINE_CHANGED', null, null, `${c.due_at ? `${d(c.due_at)} → ` : ''}${d(dueAt)}. ${reason}`, at);
    setStatus(c, c.status, at, { due_at: dueAt });
    notify(c.reporter_id, id, 'STATUS', `The deadline for ${ref(id)} changed to ${d(dueAt)}.`, at);
  });
}

export function submitResolution(actor: Actor, id: number, note: string, photos: string[], at = Date.now()) {
  if (!photos.length) throw bad('Upload at least one photo of the finished work.', { photos: 'A photo is required.' });
  tx(() => {
    const c = officerCase(actor, id, ['ASSIGNED', 'IN_PROGRESS'], 'resolve');
    const from = c.status;
    const round = c.resolution_round + 1;
    setStatus(c, 'AWAITING_CONFIRMATION', at, { resolution_round: round, resolution_at: at });
    addEvidence(id, actor.id, 'RESOLUTION', photos, at, round);
    record(id, actor, 'RESOLUTION_SUBMITTED', from, 'AWAITING_CONFIRMATION', note, at);
    notify(c.reporter_id, id, 'RESOLUTION', `${ref(id)} was marked as fixed. Please check and confirm within ${CONFIRMATION_WINDOW_DAYS} days.`, at);
    for (const v of verifierIds(id)) notify(v, id, 'RESOLUTION', `${ref(id)}, which you confirmed, was marked as fixed. Is it?`, at);
  });
}

/* ---------- Resolution confirmation ---------- */

const VOTABLE: Status[] = ['AWAITING_CONFIRMATION', 'DISPUTED', 'RESOLVED_UNCONFIRMED'];

export function canVote(actor: Actor | null, c: Row): boolean {
  if (!actor || actor.role !== 'CITIZEN' || !VOTABLE.includes(c.status)) return false;
  // An admin ruling closes the round; only a genuinely silent round accepts late answers.
  if (c.status === 'RESOLVED_UNCONFIRMED' && get("SELECT 1 FROM resolution_votes WHERE complaint_id = ? AND round = ? AND vote = 'REJECT'", c.id, c.resolution_round)) return false;
  const involved = c.reporter_id === actor.id || get('SELECT 1 FROM verifications WHERE complaint_id = ? AND user_id = ?', c.id, actor.id);
  return Boolean(involved) && !get('SELECT 1 FROM resolution_votes WHERE complaint_id = ? AND round = ? AND user_id = ?', c.id, c.resolution_round, actor.id);
}

export function voteResolution(actor: Actor, id: number, vote: 'CONFIRM' | 'REJECT', comment: string, photos: string[], at = Date.now()) {
  tx(() => {
    const c = load(id);
    if (!VOTABLE.includes(c.status)) throw conflict('This complaint is not waiting for confirmation.');
    if (!canVote(actor, c)) throw forbidden('Only the reporter and the citizens who confirmed this report can answer, once per repair.');
    if (vote === 'REJECT' && comment.length < 5) throw bad('Tell us what is still wrong.', { comment: 'Tell us what is still wrong.' });
    insert('resolution_votes', { complaint_id: id, round: c.resolution_round, user_id: actor.id, vote, comment, created_at: at });
    addEvidence(id, actor.id, 'DISPUTE', photos, at, c.resolution_round);
    const from = c.status as Status;
    const count = (v: string) => get<{ n: number }>('SELECT COUNT(*) n FROM resolution_votes WHERE complaint_id = ? AND round = ? AND vote = ?', id, c.resolution_round, v)!.n;

    if (vote === 'CONFIRM') {
      const isReporter = c.reporter_id === actor.id;
      // The reporter settles it alone; otherwise two neighbours who confirmed the problem can.
      const settled = from !== 'DISPUTED' && (isReporter || count('CONFIRM') >= 2);
      if (settled) setStatus(c, 'RESOLVED', at, { closed_at: at });
      record(id, actor, 'FIX_CONFIRMED', settled ? from : null, settled ? 'RESOLVED' : null, comment, at);
      if (settled) {
        if (c.officer_id) notify(c.officer_id, id, 'CONFIRMED', `Citizens confirmed that ${ref(id)} is fixed.`, at);
        if (!isReporter) notify(c.reporter_id, id, 'CONFIRMED', `Neighbours confirmed that ${ref(id)} is fixed.`, at);
      }
      return;
    }
    if (count('REJECT') >= REJECTIONS_TO_REOPEN) {
      record(id, actor, 'FIX_REJECTED', null, null, comment, at);
      reopen(c, null, `${REJECTIONS_TO_REOPEN} independent citizens said the problem is not fixed.`, at);
    } else {
      setStatus(c, 'DISPUTED', at, { closed_at: null });
      record(id, actor, 'FIX_REJECTED', from, 'DISPUTED', comment, at);
      for (const a of all("SELECT id FROM users WHERE role = 'ADMIN' AND active = 1")) notify(a.id, id, 'DISPUTED', `${ref(id)}: a citizen says the fix did not work. Please review.`, at);
      if (c.officer_id) notify(c.officer_id, id, 'DISPUTED', `A citizen says ${ref(id)} is not fixed. An admin will review it.`, at);
    }
  });
}

function reopen(c: Row, actor: Actor | null, note: string, at: number) {
  const from = c.status as Status;
  const due = at + SLA_HOURS[priorityOf({ ...c, closed_at: null }, at).level] * HOUR;
  setStatus(c, 'REOPENED', at, { closed_at: null, due_at: due });
  record(c.id, actor, 'REOPENED', from, 'REOPENED', note, at);
  notify(c.reporter_id, c.id, 'REOPENED', `${ref(c.id)} was reopened.`, at);
  if (c.officer_id) notify(c.officer_id, c.id, 'REOPENED', `${ref(c.id)} was reopened: ${note}`, at);
}

/* ---------- Admin decisions ---------- */

const requireAdmin = (a: Actor) => {
  if (a.role !== 'ADMIN') throw forbidden();
};

export function ruleOnDispute(actor: Actor, id: number, decision: 'REOPEN' | 'ACCEPT_FIX', note: string, at = Date.now()) {
  requireAdmin(actor);
  tx(() => {
    const c = load(id);
    if (c.status !== 'DISPUTED') throw conflict('This complaint is not disputed.');
    if (decision === 'REOPEN') return reopen(c, actor, note, at);
    setStatus(c, 'RESOLVED_UNCONFIRMED', at, { closed_at: at });
    record(id, actor, 'DISPUTE_DISMISSED', 'DISPUTED', 'RESOLVED_UNCONFIRMED', note, at);
    notify(c.reporter_id, id, 'STATUS', `An admin reviewed the dispute on ${ref(id)} and accepted the fix: ${note}`, at);
  });
}

function closeAs(c: Row, actor: Actor, reason: string, at: number) {
  const from = c.status as Status;
  setStatus(c, 'REJECTED', at, { reject_reason: reason, closed_at: at });
  record(c.id, actor, 'REJECTED', from, 'REJECTED', reason, at);
  notify(c.reporter_id, c.id, 'REJECTED', `${ref(c.id)} was closed: ${reason}`, at);
}

export function decideFlag(actor: Actor, flagId: number, decision: 'UPHELD' | 'DISMISSED', note: string, at = Date.now()) {
  requireAdmin(actor);
  tx(() => {
    const f = get('SELECT * FROM flags WHERE id = ?', flagId);
    if (!f) throw notFound();
    if (f.status !== 'OPEN') throw conflict('This flag was already reviewed.');
    const c = load(f.complaint_id);
    run('UPDATE flags SET status = ?, decided_by = ?, decision_note = ? WHERE id = ?', decision, actor.id, note, flagId);
    if (decision === 'DISMISSED') record(c.id, actor, 'FLAG_DISMISSED', null, null, note, at);
    else if (CLOSED.includes(c.status)) record(c.id, actor, 'FLAG_UPHELD', null, null, note, at);
    else closeAs(c, actor, note, at);
  });
}

export function decideDuplicate(actor: Actor, dupId: number, decision: 'CONFIRMED' | 'DISMISSED', at = Date.now()) {
  tx(() => {
    const d = get('SELECT * FROM duplicates WHERE id = ?', dupId);
    if (!d) throw notFound();
    const c = load(d.complaint_id);
    if (!(actor.role === 'ADMIN' || (actor.role === 'OFFICER' && actor.department_id === c.department_id))) throw forbidden();
    if (d.status !== 'OPEN') throw conflict('This match was already reviewed.');
    if (decision === 'CONFIRMED' && CLOSED.includes(c.status)) throw conflict('This complaint is already closed. Mark the match as two separate problems instead.');
    if (decision === 'CONFIRMED' && !['PENDING', 'VERIFIED', 'ACCEPTED'].includes(c.status)) throw conflict('Work on this complaint has already started, so it can no longer be merged.');
    run('UPDATE duplicates SET status = ?, decided_by = ? WHERE id = ?', decision, actor.id, dupId);
    if (decision === 'CONFIRMED') closeAs(c, actor, `Duplicate of ${ref(d.other_id)}. Please follow that report instead.`, at);
    else record(c.id, actor, 'DUPLICATE_DISMISSED', null, null, `Not the same problem as ${ref(d.other_id)}`, at);
  });
}

/* ---------- Scheduled rule ---------- */

/** Closes repairs nobody answered within the confirmation window. */
export function sweepUnconfirmed(now = Date.now()): number {
  const stale = all("SELECT * FROM complaints WHERE status = 'AWAITING_CONFIRMATION' AND resolution_at <= ?", now - CONFIRMATION_WINDOW_DAYS * DAY);
  for (const c of stale)
    tx(() => {
      const at = c.resolution_at + CONFIRMATION_WINDOW_DAYS * DAY;
      setStatus(c, 'RESOLVED_UNCONFIRMED', at, { closed_at: at });
      record(c.id, null, 'WINDOW_EXPIRED', 'AWAITING_CONFIRMATION', 'RESOLVED_UNCONFIRMED', `No citizen response within ${CONFIRMATION_WINDOW_DAYS} days`, at);
      notify(c.reporter_id, c.id, 'STATUS', `${ref(c.id)} closed as resolved but unconfirmed. You can still answer.`, at);
    });
  return stale.length;
}
