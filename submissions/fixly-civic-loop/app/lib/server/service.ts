import { inLahore } from "../lahore";
import "server-only";
import { db, tx, now } from "./db";
import { HttpError } from "./http";
import type { User } from "./auth";
import { haversineKm } from "../rules";
import { sendWhatsApp } from "./whatsapp";
import { transition as check, severityScore, severityLevel, karachiDayStart, roundCoord, OPEN, type Status, type Actor, type Level } from "../rules";

type Row = Record<string, string | number | null>;
const all = (sql: string, ...p: (string | number | null)[]) => db().prepare(sql).all(...p) as Row[];
const one = (sql: string, ...p: (string | number | null)[]) => db().prepare(sql).get(...p) as Row | undefined;
const run = (sql: string, ...p: (string | number | null)[]) => db().prepare(sql).run(...p);

export function settings() {
  const m = Object.fromEntries(all("SELECT key,value FROM settings").map((r) => [r.key as string, r.value as string]));
  const fast = m.fast_timers === "1";
  return { dailyLimit: fast ? 3 : +m.daily_limit, overdueHours: fast ? 2 / 60 : +m.overdue_hours, answerHours: fast ? 2 / 60 : +m.answer_hours, overdueUpvotes: fast ? 3 : +m.overdue_upvotes, fast };
}
const CAT_DEPT: Record<string, number> = { "Water & sewerage": 2, Garbage: 5, Roads: 6, Electricity: 3, "Smog & burning": 4, Gas: 7, Internet: 1 };
export const CATEGORIES = Object.keys(CAT_DEPT);
/** Department for a category. Falls back to the General Department if the mapped one does not exist (for example an empty database). */
export const deptFor = (cat: string) => { const d = CAT_DEPT[cat] ?? 1; return d === 1 || one("SELECT 1 x FROM departments WHERE id=?", d) ? d : 1; };

function notify(userId: number | null, text: string, link: string, wa = true) {
  if (!userId) return;
  run("INSERT INTO notifications(user_id,text,link,created_at) VALUES(?,?,?,?)", userId, text, link, now());
  // Also on WhatsApp, but only for a verified number the person switched on. Never blocks or fails the action.
  if (wa) { const u = one("SELECT phone FROM users WHERE id=? AND whatsapp_optin=1 AND phone_verified_at IS NOT NULL AND deleted_at IS NULL", userId); if (u?.phone) void sendWhatsApp(u.phone as string, `Fixly: ${text}${process.env.APP_URL ? `\n${process.env.APP_URL}${link}` : ""}`).catch((e) => console.error("whatsapp failed", e)); }
}
function notifyDept(deptId: number | null, text: string, link: string, branchId: number | null = null) { if (deptId) all("SELECT id FROM users WHERE department_id=? AND role='department' AND (is_head=1 OR branch_id IS NULL OR branch_id=?)", deptId, branchId ?? -1).forEach((u) => notify(u.id as number, text, link)); }
/** Nearest branch of a department within 25 km, else null (a department head then handles it). */
export function nearestBranch(deptId: number, lat: number, lng: number): number | null {
  const b = all("SELECT id,lat,lng FROM branches WHERE department_id=?", deptId).map((x) => ({ id: x.id as number, d: haversineKm(lat, lng, x.lat as number, x.lng as number) })).sort((a, c) => a.d - c.d)[0];
  return b && b.d <= 25 ? b.id : null;
}
/** Can this department user act on this complaint? General desk and heads see the whole department, branch staff only their branch. */
function deptCan(me: User, c: Row) { return me.isGeneral || (c.department_id === me.departmentId && (me.isHead || me.branchId == null || c.branch_id === me.branchId)); }
function notifyAdmins(text: string, link: string, wa = true) { all("SELECT id FROM users WHERE role='admin'").forEach((u) => notify(u.id as number, text, link, wa)); }
function event(id: string, actorId: number | null, role: string, from: string | null, to: string, reason: string | null) { run("INSERT INTO events(complaint_id,actor_id,role,from_status,to_status,reason,created_at) VALUES(?,?,?,?,?,?,?)", id, actorId, role, from, to, reason, now()); }
function xDraft(id: string, why: string) {
  const c = one("SELECT c.title,c.category,d.handle FROM complaints c LEFT JOIN departments d ON d.id=c.department_id WHERE c.id=?", id)!;
  // No names, photos, plates or exact addresses: only title, category and a department handle.
  const text = `${c.category}: "${c.title}" ${why} ${c.handle ?? ""} please respond.`.replace(/\s+/g, " ").slice(0, 280);
  if (!one("SELECT id FROM x_drafts WHERE complaint_id=? AND status='draft' AND text LIKE ?", id, `%${why.slice(0, 12)}%`)) run("INSERT INTO x_drafts(complaint_id,text,created_at) VALUES(?,?,?)", id, text, now());
}

/** Lazy timers: run before reads. Idempotent. */
export function sweep() {
  const s = settings(); const t = Date.now();
  tx(() => {
    all("SELECT id,reporter_id FROM complaints WHERE status='marked_solved' AND solved_at < ?", new Date(t - s.answerHours * 3600_000).toISOString()).forEach((c) => {
      run("UPDATE complaints SET status='admin_review',review_reason='No answer from the reporter',updated_at=? WHERE id=?", now(), c.id);
      event(c.id as string, null, "system", "marked_solved", "admin_review", "No answer from the reporter in time");
      notify(c.reporter_id as number, "We sent a repair to an admin because you did not answer in time.", `/complaint/${c.id}`);
      notifyAdmins(`${c.id} needs review: reporter did not answer.`, "/admin");
    });
    all(`SELECT c.id,(SELECT COUNT(*) FROM upvotes u WHERE u.complaint_id=c.id) v FROM complaints c WHERE c.status IN('submitted','processing','reopened') AND c.overdue_drafted=0 AND c.created_at < ?`, new Date(t - s.overdueHours * 3600_000).toISOString()).forEach((c) => {
      if ((c.v as number) >= s.overdueUpvotes) { xDraft(c.id as string, `is overdue with ${c.v} upvotes.`); run("UPDATE complaints SET overdue_drafted=1 WHERE id=?", c.id); notifyAdmins(`X draft created for overdue ${c.id}.`, "/admin"); }
    });
  });
}

export type Filters = { lat?: number; lng?: number; radiusKm?: number; tab?: "active" | "resolved"; category?: string; sort?: "new" | "votes" };
const hav = (a: number, b: number, c: number, d: number) => { const R = 6371, r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

function shape(r: Row, me?: User | null, from?: { lat: number; lng: number }) {
  const votes = r.votes as number; const days = (Date.now() - Date.parse(r.created_at as string)) / 86400_000;
  const score = severityScore(r.severity as Level, votes, days); const s = settings();
  const open = OPEN.includes(r.status as Status);
  return {
    id: r.id, title: r.title, description: r.description, category: r.category, status: r.status, votes, upvoted: !!r.mine,
    severity: severityLevel(score), score, area: r.area, department: r.dept, departmentId: r.department_id,
    lat: roundCoord(r.lat as number), lng: roundCoord(r.lng as number), createdAt: r.created_at, updatedAt: r.updated_at,
    overdue: open && Date.now() - Date.parse(r.created_at as string) > s.overdueHours * 3600_000,
    reopens: r.reopen_count, comeback: !!r.comeback_of, distanceKm: from ? Math.round(hav(from.lat, from.lng, r.lat as number, r.lng as number) * 10) / 10 : undefined,
    mine: me ? r.reporter_id === me.id : false,
  };
}
const BASE_SQL = `SELECT c.*,a.name_en area,d.name dept,(SELECT COUNT(*) FROM upvotes u WHERE u.complaint_id=c.id) votes,
  EXISTS(SELECT 1 FROM upvotes u WHERE u.complaint_id=c.id AND u.user_id=?) mine FROM complaints c LEFT JOIN areas a ON a.id=c.area_id LEFT JOIN departments d ON d.id=c.department_id`;

export function listPublic(f: Filters, me: User | null) {
  sweep();
  const rows = all(`${BASE_SQL} WHERE c.hidden=0 AND c.status NOT IN('discarded','withdrawn','admin_review')`, me?.id ?? 0);
  const from = f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : undefined;
  let out = rows.map((r) => shape(r, me, from));
  if (from && f.radiusKm) out = out.filter((c) => (c.distanceKm ?? 0) <= f.radiusKm!);
  out = out.filter((c) => (f.tab === "resolved" ? c.status === "confirmed" : c.status !== "confirmed" && c.status !== "closed_by_admin"));
  if (f.category && f.category !== "All") out = out.filter((c) => c.category === f.category);
  // "Urgent" = severity score (severity assigned at filing by the AI model/rules + upvotes + days open). "New" = latest first.
  const t = (c: { createdAt: unknown }) => Date.parse(c.createdAt as string);
  out.sort((a, b) => (f.sort === "new" ? t(b) - t(a) : b.score - a.score || t(b) - t(a)));
  return out;
}

export function mine(me: User) {
  sweep(); return all(`${BASE_SQL} WHERE c.reporter_id=? AND c.hidden=0 ORDER BY c.updated_at DESC`, me.id, me.id).map((r) => shape(r, me));
}

function canSeePrivate(me: User | null, c: Row) {
  if (!me) return false;
  if (me.role === "admin") return true;
  if (me.role === "citizen") return c.reporter_id === me.id;
  return deptCan(me, c);
}
export function getComplaint(id: string, me: User | null) {
  sweep();
  const r = one(`${BASE_SQL} WHERE c.id=?`, me?.id ?? 0, id);
  if (!r || (r.hidden && me?.role !== "admin")) throw new HttpError(404, "Complaint not found.");
  const priv = canSeePrivate(me, r);
  if (["discarded", "withdrawn", "admin_review"].includes(r.status as string) && !priv) throw new HttpError(404, "Complaint not found.");
  const base = shape(r, me);
  const events = all("SELECT role,from_status,to_status,reason,created_at,actor_id FROM events WHERE complaint_id=? ORDER BY id", id).map((e) => ({
    role: e.role, from: e.from_status, to: e.to_status, createdAt: e.created_at,
    reason: priv ? e.reason : undefined, // reasons can quote private details
    by: e.role === "citizen" ? (me && e.actor_id === me.id ? "You" : "Reporter") : e.role === "system" ? "System" : e.role === "admin" ? "Admin" : (r.dept as string),
  }));
  const photos = priv ? all("SELECT id,kind FROM photos WHERE complaint_id=? ORDER BY created_at", id).map((p) => ({ id: p.id, kind: p.kind })) : [];
  const s = settings();
  return { ...base, events, photos, isReporter: (me?.role === "citizen" || me?.role === "admin") && r.reporter_id === me.id,
    solveNote: priv ? r.solve_note : null, reviewReason: priv ? r.review_reason : null, final: !!r.final, rejectedCount: r.rejected_count, redirectCount: r.redirect_count,
    answerDeadline: r.status === "marked_solved" && r.solved_at ? new Date(Date.parse(r.solved_at as string) + s.answerHours * 3600_000).toISOString() : null,
    comebackOf: r.comeback_of,
    // reporter identity: only an admin gets it
    reporter: me?.role === "admin" ? one("SELECT id,name,email FROM users WHERE id=?", r.reporter_id as number) : undefined };
}
export function photoAccess(photoId: string, me: User | null) {
  const p = one("SELECT p.file,p.complaint_id,c.reporter_id,c.department_id,c.branch_id FROM photos p JOIN complaints c ON c.id=p.complaint_id WHERE p.id=?", photoId);
  if (!p || !me) return null;
  return canSeePrivate(me, { reporter_id: p.reporter_id, department_id: p.department_id, branch_id: p.branch_id }) ? (p.file as string) : null;
}

const BAD = /\b(fuck|shit|bitch|madarchod|bhenchod)\b/i; const SPAM = /(https?:\/\/|www\.)|(.)\2{9,}|\b(casino|viagra|crypto)\b/i;
export function classify(text: string): "ok" | "doubt" | "abuse" { return BAD.test(text) ? "abuse" : SPAM.test(text) ? "doubt" : "ok"; }

export function createComplaint(me: User, i: { title: string; description: string; category: string; severity: Level; lat: number; lng: number; areaId?: number; comebackOf?: string }) {
  if (me.role !== "citizen" && me.role !== "admin") throw new HttpError(403, "Only citizens can report.");
  if (!me.verified) throw new HttpError(403, "Verify your email first. We sent you a link.");
  if (!inLahore(i.lat, i.lng)) throw new HttpError(400, "Fixly covers Lahore only. Place the pin inside the green line.");
  const lim = settings().dailyLimit;
  const used = (one("SELECT COUNT(*) c FROM complaints WHERE reporter_id=? AND created_at>=?", me.id, karachiDayStart().toISOString())!.c as number);
  if (used >= lim) throw new HttpError(429, `You can report ${lim} issues a day. Try again tomorrow.`);
  const area = i.areaId ?? ((all("SELECT id,lat,lng FROM areas").sort((a, b) => hav(i.lat, i.lng, a.lat as number, a.lng as number) - hav(i.lat, i.lng, b.lat as number, b.lng as number))[0]?.id as number) ?? null);
  const verdict = classify(`${i.title} ${i.description}`);
  const status: Status = verdict === "abuse" ? "discarded" : verdict === "doubt" ? "admin_review" : "submitted";
  return tx(() => {
    const seq = ((one("SELECT COALESCE(MAX(seq),1000) m FROM complaints")!.m as number) + 1); const id = `FX-${seq}`;
    const dept = deptFor(i.category); const branch = nearestBranch(dept, i.lat, i.lng);
    run(`INSERT INTO complaints(id,seq,title,description,category,severity,lat,lng,area_id,status,reporter_id,department_id,branch_id,created_at,updated_at,comeback_of,review_reason) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id, seq, i.title, i.description, i.category, i.severity, i.lat, i.lng, area, status, me.id, dept, branch, now(), now(), i.comebackOf ?? null, status === "admin_review" ? "Held for review: the system was unsure" : null);
    event(id, me.id, "citizen", null, status, status === "discarded" ? "Clear abuse" : status === "admin_review" ? "Doubtful report" : null);
    if (status === "submitted") notifyDept(dept, `New complaint: ${i.title}`, "/desk", branch);
    if (status === "admin_review") notifyAdmins(`${id} held for review.`, "/admin");
    return { id, status };
  });
}
export function nearbyDuplicates(cat: string, lat: number, lng: number) {
  return all("SELECT id,title,lat,lng FROM complaints WHERE category=? AND status IN('submitted','processing','reopened') AND hidden=0", cat).filter((c) => hav(lat, lng, c.lat as number, c.lng as number) <= 0.1).map((c) => ({ id: c.id, title: c.title }));
}

function authoriseDept(me: User, c: Row) { if (me.role !== "department") throw new HttpError(403, "Only a department can do this."); if (!deptCan(me, c)) throw new HttpError(403, "This complaint belongs to another department."); }

export function doTransition(me: User, id: string, to: Status, p: { note?: string; reason?: string; departmentId?: number }) {
  return tx(() => {
    const c = one("SELECT * FROM complaints WHERE id=?", id); if (!c) throw new HttpError(404, "Complaint not found.");
    const from = c.status as Status;
    // an admin acting on their own complaint can use the same reporter moves as any citizen
    const own = me.role === "admin" && c.reporter_id === me.id && check(from, to, "reporter", { note: "x", reason: "x", afterPhoto: true }).ok;
    const by: Actor = me.role === "citizen" || own ? "reporter" : me.role;
    if (by === "reporter" && c.reporter_id !== me.id) throw new HttpError(403, "Only the person who reported this can do that.");
    if (by === "department") authoriseDept(me, c);
    if (by === "reporter" && to === "withdrawn" && c.ever_processed) throw new HttpError(400, "It has already been processed, so it cannot be withdrawn.");
    if (by === "reporter" && to === "reopened" && from === "rejected" && c.final) throw new HttpError(400, "This rejection was upheld by an admin and is final.");
    const hasAfter = !!one("SELECT 1 x FROM photos WHERE complaint_id=? AND kind='after'", id);
    const r = check(from, to, by, { note: p.note, reason: p.reason, afterPhoto: hasAfter });
    if (!r.ok) throw new HttpError(400, r.error);
    const reason = p.reason?.trim() || p.note?.trim() || null;
    let upd = "status=?,updated_at=?"; const args: (string | number | null)[] = [to, now()];
    if (to === "processing") upd += ",ever_processed=1";
    if (to === "marked_solved") { upd += ",solved_at=?,solve_note=?"; args.push(now(), p.note!.trim()); }
    if (to === "rejected") upd += ",rejected_count=rejected_count+1" + (by === "admin" ? ",final=1" : "");
    if (to === "discarded" && by === "admin") upd += ",final=1";
    if (to === "reopened" && by !== "admin") upd += ",reopen_count=reopen_count+1";
    if (to === "submitted" && by === "admin" && p.departmentId) { upd += ",department_id=?,branch_id=?"; args.push(p.departmentId, nearestBranch(p.departmentId, c.lat as number, c.lng as number)); }
    if (to === "submitted") upd += ",review_reason=NULL";
    run(`UPDATE complaints SET ${upd} WHERE id=?`, ...args, id);
    event(id, me.id, by === "reporter" ? "citizen" : me.role, from, to, reason);
    const fresh = one("SELECT * FROM complaints WHERE id=?", id)!;
    // system escalations
    if ((to === "rejected" && by === "department" && (fresh.rejected_count as number) >= 3) || (to === "reopened" && by === "reporter" && (fresh.reopen_count as number) >= 3)) {
      const why = to === "rejected" ? "Third rejection" : "Third reopen";
      run("UPDATE complaints SET status='admin_review',review_reason=?,updated_at=? WHERE id=?", why, now(), id);
      event(id, null, "system", to, "admin_review", why);
      xDraft(id, to === "rejected" ? "was rejected three times." : "was reopened three times.");
      notifyAdmins(`${id} needs review: ${why.toLowerCase()}.`, "/admin");
    }
    if (to === "discarded" && by === "reporter") { /* n/a */ }
    if (from === "discarded" && to === "admin_review") { run("UPDATE complaints SET review_reason='Appeal against discard' WHERE id=?", id); notifyAdmins(`${id}: appeal against discard.`, "/admin"); }
    // notifications
    const link = `/complaint/${id}`; const title = c.title as string;
    if (by === "department" || by === "admin") {
      if (to === "marked_solved") notify(c.reporter_id as number, `${title}: marked solved. Is it really fixed? Your answer is needed.`, link);
      else if (to === "processing") notify(c.reporter_id as number, `${title}: now being processed.`, link);
      else if (to === "rejected") notify(c.reporter_id as number, `${title}: rejected. Reason: ${reason}`, link);
      else if (to === "closed_by_admin") notify(c.reporter_id as number, `${title}: closed by an admin.`, link);
      else if (to === "reopened" || to === "submitted") { notify(c.reporter_id as number, `${title}: ${to === "submitted" ? "accepted and assigned" : "returned to the department"}.`, link); notifyDept(fresh.department_id as number, `${title} is back in your queue.`, "/desk", fresh.branch_id as number | null); }
    }
    if (by === "reporter" && (to === "reopened")) notifyDept(c.department_id as number, `${title}: reporter says it is still broken.`, "/desk", c.branch_id as number | null);
    return one("SELECT status FROM complaints WHERE id=?", id)!.status as Status;
  });
}

export function redirect(me: User, id: string, reason: string, toDept: number) {
  if (!reason.trim()) throw new HttpError(400, "A redirect needs a reason.");
  return tx(() => {
    const c = one("SELECT * FROM complaints WHERE id=?", id); if (!c) throw new HttpError(404, "Complaint not found.");
    authoriseDept(me, c);
    if (!OPEN.includes(c.status as Status)) throw new HttpError(400, "It cannot be redirected from here.");
    if (!one("SELECT id FROM departments WHERE id=?", toDept) || toDept === c.department_id) throw new HttpError(400, "Choose a different department.");
    const n = (c.redirect_count as number) + 1;
    if (n >= 2) {
      run("UPDATE complaints SET redirect_count=?,status='admin_review',review_reason='Redirected twice',updated_at=? WHERE id=?", n, now(), id);
      event(id, me.id, "department", c.status as string, "admin_review", `Redirected twice. ${reason}`); notifyAdmins(`${id} redirected twice: assign it or send to General.`, "/admin");
    } else {
      const nb = nearestBranch(toDept, c.lat as number, c.lng as number); run("UPDATE complaints SET redirect_count=?,department_id=?,branch_id=?,updated_at=? WHERE id=?", n, toDept, nb, now(), id);
      event(id, me.id, "department", c.status as string, c.status as string, `Redirected. ${reason}`); notifyDept(toDept, `${c.title} was redirected to you.`, "/desk", nb);
    }
    notify(c.reporter_id as number, `${c.title}: redirected to another department.`, `/complaint/${id}`);
  });
}

export function toggleUpvote(me: User, id: string) {
  if (!me.verified) throw new HttpError(403, "Verify your email first. We sent you a link.");
  if (me.role !== "citizen" && me.role !== "admin") throw new HttpError(403, "Only citizens can upvote.");
  return tx(() => {
    const c = one("SELECT reporter_id,status,hidden FROM complaints WHERE id=?", id); if (!c || c.hidden) throw new HttpError(404, "Complaint not found.");
    if (c.reporter_id === me.id) throw new HttpError(400, "You cannot upvote your own complaint.");
    if (["discarded", "withdrawn"].includes(c.status as string)) throw new HttpError(400, "This complaint is closed to votes.");
    const had = one("SELECT 1 x FROM upvotes WHERE user_id=? AND complaint_id=?", me.id, id);
    if (had) run("DELETE FROM upvotes WHERE user_id=? AND complaint_id=?", me.id, id); else run("INSERT OR IGNORE INTO upvotes(user_id,complaint_id) VALUES(?,?)", me.id, id);
    return { upvoted: !had, votes: one("SELECT COUNT(*) c FROM upvotes WHERE complaint_id=?", id)!.c as number };
  });
}
export function editOwn(me: User, id: string, p: { title?: string; description?: string; hide?: boolean }) {
  const c = one("SELECT * FROM complaints WHERE id=?", id); if (!c || c.reporter_id !== me.id) throw new HttpError(403, "Only the reporter can edit this.");
  if (c.ever_processed || c.status !== "submitted") throw new HttpError(400, "It can only be edited before a department starts on it.");
  if (p.hide) { run("UPDATE complaints SET hidden=1 WHERE id=?", id); return; }
  run("UPDATE complaints SET title=COALESCE(?,title),description=COALESCE(?,description),updated_at=? WHERE id=?", p.title ?? null, p.description ?? null, now(), id);
}

export function deskQueue(me: User) {
  sweep();
  const scoped = !me.isGeneral && !me.isHead && me.branchId != null;
  const where = me.isGeneral ? "1=1" : scoped ? "c.department_id=? AND c.branch_id=?" : "c.department_id=?"; const args = me.isGeneral ? [me.id] : scoped ? [me.id, me.departmentId, me.branchId] : [me.id, me.departmentId];
  return all(`${BASE_SQL} WHERE ${where} AND c.hidden=0 AND c.status IN('submitted','processing','reopened','marked_solved','rejected','confirmed','closed_by_admin') ORDER BY c.updated_at DESC`, ...(args as number[])).map((r) => ({ ...shape(r, me), reporter: undefined, solvedAt: r.solved_at, rejectedCount: r.rejected_count, redirectCount: r.redirect_count })).sort((a, b) => b.score - a.score);
}
export function adminQueue() {
  sweep();
  const reviews = all("SELECT c.id,c.title,c.status,c.review_reason,c.rejected_count,c.reopen_count,c.redirect_count,d.name dept,(SELECT reason FROM events e WHERE e.complaint_id=c.id AND e.role='department' ORDER BY e.id DESC LIMIT 1) deptNote FROM complaints c LEFT JOIN departments d ON d.id=c.department_id WHERE c.status='admin_review' ORDER BY c.updated_at DESC");
  const drafts = all("SELECT x.*,c.title FROM x_drafts x JOIN complaints c ON c.id=x.complaint_id ORDER BY x.id DESC");
  const unanswered = all("SELECT id,title,solved_at FROM complaints WHERE status='marked_solved' ORDER BY solved_at");
  return { reviews, drafts, unanswered, departments: all("SELECT id,name FROM departments"), settings: settings() };
}
export function audit(me: User, action: string, detail: string) { run("INSERT INTO audit_log(actor_id,action,detail,created_at) VALUES(?,?,?,?)", me.id, action, detail, now()); }
export function updateDraft(me: User, id: number, p: { text?: string; action?: "approve" | "reject" | "posted"; url?: string }) {
  const d = one("SELECT * FROM x_drafts WHERE id=?", id); if (!d) throw new HttpError(404, "Draft not found.");
  if (p.text != null) {
    if (/\b\d{4}-?\d{4,}\b|\b[A-Z]{2,3}-\d{2,4}\b/.test(p.text)) throw new HttpError(400, "Remove plates or long numbers from the post.");
    run("UPDATE x_drafts SET text=? WHERE id=?", p.text.slice(0, 280), id);
  }
  if (p.action === "approve") { run("UPDATE x_drafts SET status='approved' WHERE id=?", id); audit(me, "x_approve", `draft ${id}`); }
  if (p.action === "reject") { run("UPDATE x_drafts SET status='rejected' WHERE id=?", id); audit(me, "x_reject", `draft ${id}`); }
  if (p.action === "posted") {
    if (d.status !== "approved") throw new HttpError(400, "Approve the draft first.");
    if (!/^https:\/\/(x|twitter)\.com\/[^/]+\/status\/\d+/.test(p.url ?? "")) throw new HttpError(400, "Paste the link to the post.");
    run("UPDATE x_drafts SET status='posted',url=? WHERE id=?", p.url!, id); audit(me, "x_posted", `draft ${id}`);
  }
}
export function notifications(me: User) { return { items: all("SELECT id,text,link,read,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC, id DESC LIMIT 30", me.id), unread: one("SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0", me.id)!.c }; }
export function markRead(me: User) { run("UPDATE notifications SET read=1 WHERE user_id=?", me.id); }

/** Public numbers are rebuilt at most once an hour, so every page shows the same figures between refreshes. */
const STATS_TTL_MS = 60 * 60 * 1000;
const STATS_SHAPE = 3; // bump when the fields of stats() change
export function stats() {
  const g = globalThis as unknown as { __fixlyStats?: { at: number; ver: number; v: ReturnType<typeof computeStats> } };
  // `ver` drops a copy built by older code (a dev server keeps globalThis across edits) instead of serving it for up to an hour
  if (!g.__fixlyStats || g.__fixlyStats.ver !== STATS_SHAPE || Date.now() - g.__fixlyStats.at >= STATS_TTL_MS) g.__fixlyStats = { at: Date.now(), ver: STATS_SHAPE, v: computeStats() };
  return g.__fixlyStats.v;
}
function computeStats() {
  sweep();
  const c = (w: string) => one(`SELECT COUNT(*) c FROM complaints WHERE hidden=0 AND status NOT IN('discarded','withdrawn') ${w}`)!.c as number;
  const dep = all(`SELECT d.id,d.name,COUNT(c.id) received,SUM(c.status='confirmed') confirmed,SUM(c.reopen_count>0 OR c.comeback_of IS NOT NULL) came_back,
    ROUND(AVG(CASE WHEN c.status='confirmed' THEN (julianday(c.updated_at)-julianday(c.created_at)) END),1) avg_days FROM departments d LEFT JOIN complaints c ON c.department_id=d.id AND c.hidden=0 WHERE d.is_general=0 GROUP BY d.id ORDER BY received DESC`);
  const week = new Date(Date.now() - 7 * 86400_000).toISOString();
  // five weekly buckets per department, oldest first: complaints filed, and repairs confirmed, in each week
  const WEEKS = 5, trend = new Map<number, { received: number[]; confirmed: number[] }>();
  const bucket = (iso: string) => { const k = Math.floor((Date.now() - Date.parse(iso)) / (7 * 86400_000)); return k >= 0 && k < WEEKS ? WEEKS - 1 - k : -1; };
  all("SELECT department_id dep,created_at,updated_at,status FROM complaints WHERE hidden=0 AND status NOT IN('discarded','withdrawn') AND department_id IS NOT NULL AND (created_at>? OR (status='confirmed' AND updated_at>?))", new Date(Date.now() - WEEKS * 7 * 86400_000).toISOString(), new Date(Date.now() - WEEKS * 7 * 86400_000).toISOString()).forEach((r) => {
    const t = trend.get(r.dep as number) ?? { received: Array(WEEKS).fill(0), confirmed: Array(WEEKS).fill(0) }; trend.set(r.dep as number, t);
    const a = bucket(r.created_at as string); if (a >= 0) t.received[a]++;
    if (r.status === "confirmed") { const b = bucket(r.updated_at as string); if (b >= 0) t.confirmed[b]++; }
  });
  const st = settings();
  return {
    asOf: new Date().toISOString(), since: week,
    rules: { answerHours: Math.round(st.answerHours), dailyLimit: st.dailyLimit, overdueUpvotes: st.overdueUpvotes, fast: st.fast },
    totals: { registered: c(""), confirmed: c("AND status='confirmed'"), closedByAdmin: c("AND status='closed_by_admin'"), inProgress: c("AND status IN('processing','marked_solved','reopened','admin_review')"), waiting: c("AND status='submitted'") },
    categories: all("SELECT category name,COUNT(*) n FROM complaints WHERE hidden=0 AND status NOT IN('discarded','withdrawn') GROUP BY category ORDER BY n DESC").map((r) => [r.name as string, r.n as number] as const),
    hotspots: all("SELECT a.id id,a.name_en name,COUNT(*) n FROM complaints c JOIN areas a ON a.id=c.area_id WHERE c.hidden=0 AND c.created_at>? AND c.status NOT IN('discarded','withdrawn') GROUP BY a.id ORDER BY n DESC LIMIT 3", week).map((r) => {
      const live = "hidden=0 AND status NOT IN('discarded','withdrawn')";
      const prev = one(`SELECT COUNT(*) c FROM complaints WHERE area_id=? AND ${live} AND created_at>? AND created_at<=?`, r.id, new Date(Date.now() - 14 * 86400_000).toISOString(), week)!.c as number;
      const cat = one(`SELECT category name,COUNT(*) n FROM complaints WHERE area_id=? AND ${live} AND created_at>? GROUP BY category ORDER BY n DESC LIMIT 1`, r.id, week);
      const daily = Array(7).fill(0) as number[];
      all(`SELECT created_at FROM complaints WHERE area_id=? AND ${live} AND created_at>?`, r.id, week).forEach((x) => { const d = Math.min(6, Math.floor((Date.now() - Date.parse(x.created_at as string)) / 86400_000)); daily[6 - d]++; });
      return { name: r.name as string, n: r.n as number, prev, topCategory: (cat?.name as string) ?? null, daily };
    }),
    weekTotal: c(`AND created_at>'${week}'`),
    severity: (() => { const m: Record<string, number> = { Low: 0, Medium: 0, High: 0, Urgent: 0 }; all(`${BASE_SQL} WHERE c.hidden=0 AND c.status IN('submitted','processing','reopened','marked_solved')`, 0).forEach((r) => { m[shape(r).severity]++; }); return m; })(),
    departments: dep.map((d) => ({ name: d.name as string, received: d.received as number, confirmed: (d.confirmed as number) ?? 0, avgDays: d.avg_days as number | null, cameBack: (d.came_back as number) ?? 0, weekly: trend.get(d.id as number) ?? { received: Array(WEEKS).fill(0), confirmed: Array(WEEKS).fill(0) } })),
  };
}
export const departments = () => all("SELECT id,name FROM departments");
export const areas = () => all("SELECT id,name_en,lat,lng FROM areas");

// ---- accounts: team, invites, deletion ----
export function branches(deptId?: number) { return all(`SELECT b.id,b.department_id departmentId,b.name,b.lat,b.lng,d.name department FROM branches b JOIN departments d ON d.id=b.department_id ${deptId ? "WHERE b.department_id=?" : ""} ORDER BY d.id,b.id`, ...(deptId ? [deptId] : [])); }
export function team(me: User) {
  if (me.role === "admin") return { departments: departments(), branches: branches(), staff: all("SELECT u.id,u.name,u.email,u.is_head isHead,u.branch_id branchId,u.department_id departmentId,d.name department FROM users u JOIN departments d ON d.id=u.department_id WHERE u.role='department' AND u.deleted_at IS NULL ORDER BY u.department_id,u.is_head DESC"), invites: openInvites(null) };
  if (me.role !== "department" || !me.isHead || !me.departmentId) throw new HttpError(403, "Only a department head can manage a team.");
  return { departments: departments().filter((d) => d.id === me.departmentId), branches: branches(me.departmentId), staff: all("SELECT u.id,u.name,u.email,u.is_head isHead,u.branch_id branchId,u.department_id departmentId FROM users u WHERE u.role='department' AND u.department_id=? AND u.deleted_at IS NULL ORDER BY u.is_head DESC", me.departmentId), invites: openInvites(me.departmentId) };
}
function openInvites(deptId: number | null) {
  return all("SELECT hash,payload,expires_at FROM tokens WHERE kind='invite' AND used_at IS NULL AND expires_at>?", now()).map((r) => ({ id: (r.hash as string).slice(0, 10), ...JSON.parse(r.payload as string), expires: r.expires_at })).filter((i) => deptId == null || i.departmentId === deptId);
}
/** Validate who may invite whom. Admin: heads or staff for any department. Head: staff (not heads) for their own department. */
export function checkInvite(me: User, i: { email: string; departmentId: number; branchId: number | null; head: boolean }) {
  if (me.role === "admin") { /* ok */ } else if (me.role === "department" && me.isHead && me.departmentId === i.departmentId) { if (i.head) throw new HttpError(403, "Only an admin can invite a department head."); } else throw new HttpError(403, "You cannot invite people to this department.");
  if (!one("SELECT id FROM departments WHERE id=? AND is_general=0", i.departmentId)) throw new HttpError(400, "Choose a department.");
  if (i.branchId != null && !one("SELECT id FROM branches WHERE id=? AND department_id=?", i.branchId, i.departmentId)) throw new HttpError(400, "That branch does not belong to the department.");
  if (!i.head && i.branchId == null) throw new HttpError(400, "Choose a branch for branch staff.");
  if (one("SELECT id FROM users WHERE email=?", i.email)) throw new HttpError(400, "That email already has an account.");
}
export function addBranch(me: User, deptId: number, name: string, lat: number, lng: number) {
  if (!(me.role === "admin" || (me.role === "department" && me.isHead && me.departmentId === deptId))) throw new HttpError(403, "Not allowed.");
  const r = run("INSERT INTO branches(department_id,name,lat,lng) VALUES(?,?,?,?)", deptId, name, lat, lng); audit(me, "branch.add", `${name} (dept ${deptId})`); return Number(r.lastInsertRowid);
}
export function removeStaff(me: User, userId: number) {
  const u = one("SELECT id,department_id,role FROM users WHERE id=? AND deleted_at IS NULL", userId);
  if (!u || u.role !== "department") throw new HttpError(404, "Person not found.");
  if (!(me.role === "admin" || (me.isHead && me.departmentId === u.department_id))) throw new HttpError(403, "Not allowed.");
  if (u.id === me.id) throw new HttpError(400, "You cannot remove yourself.");
  run("UPDATE users SET deleted_at=? WHERE id=?", now(), userId); run("DELETE FROM sessions WHERE user_id=?", userId); audit(me, "staff.remove", `user ${userId}`);
}
/** Account deletion: the person is closed out and hidden from public pages, but their data is kept in deleted_accounts. Complaints stay (anonymised) so public history and department stats do not break. */
export function deleteAccount(me: User) { closeAccount(me, me.id, "account.delete"); }
/** Admin removes someone from the website. Same closing-out as self-deletion. */
export function removeUser(me: User, userId: number) {
  if (me.role !== "admin") throw new HttpError(403, "Only an admin can change access.");
  if (userId === me.id) throw new HttpError(400, "You cannot remove yourself.");
  const u = one("SELECT id FROM users WHERE id=? AND deleted_at IS NULL", userId); if (!u) throw new HttpError(404, "Account not found.");
  closeAccount(me, userId, "account.remove");
}
function closeAccount(actor: User, id: number, action: string) {
  const t = one("SELECT role FROM users WHERE id=? AND deleted_at IS NULL", id); if (!t) throw new HttpError(404, "Account not found.");
  if (t.role === "admin" && (one("SELECT COUNT(*) c FROM users WHERE role='admin' AND deleted_at IS NULL")!.c as number) <= 1) throw new HttpError(400, "That is the only admin. Add another admin first.");
  tx(() => {
    // Fixly keeps everything the person gave us. It is copied to a private archive first; only the public-facing row is anonymised.
    const full = one("SELECT name,email,phone,phone_verified_at,whatsapp_optin,role,department_id,branch_id,is_head,created_at,email_verified_at FROM users WHERE id=?", id)!;
    const snapshot = { user: full, complaints: all("SELECT id,title,status,created_at FROM complaints WHERE reporter_id=?", id), upvotes: all("SELECT * FROM upvotes WHERE user_id=?", id), notifications: all("SELECT text,link,created_at FROM notifications WHERE user_id=?", id) };
    run("INSERT OR REPLACE INTO deleted_accounts(user_id,name,email,phone,role,created_at,deleted_at,snapshot) VALUES(?,?,?,?,?,?,?,?)", id, full.name as string, full.email as string, (full.phone as string | null) ?? null, full.role as string, full.created_at as string, now(), JSON.stringify(snapshot));
    const open = all("SELECT id FROM complaints WHERE reporter_id=? AND status IN('submitted')", id);
    open.forEach((c) => { run("UPDATE complaints SET status='withdrawn',updated_at=? WHERE id=?", now(), c.id); event(c.id as string, actor.id, actor.id === id ? "citizen" : "admin", "submitted", "withdrawn", actor.id === id ? "Account deleted" : "Account removed by an admin"); });
    run("DELETE FROM upvotes WHERE user_id=?", id); run("DELETE FROM notifications WHERE user_id=?", id); run("DELETE FROM sessions WHERE user_id=?", id); run("DELETE FROM tokens WHERE user_id=?", id);
    run("DELETE FROM phone_codes WHERE user_id=?", id); run("UPDATE users SET email=?,name='Deleted user',pass_hash='!',totp_secret=NULL,phone=NULL,phone_verified_at=NULL,whatsapp_optin=0,role='citizen',department_id=NULL,branch_id=NULL,is_head=0,deleted_at=? WHERE id=?", `deleted-${id}@deleted.invalid`, now(), id);
    audit(actor, action, `user ${id} (${full.email})`);
  });
}

export const CONTACT_TOPICS = ["General question", "Feedback", "Privacy request", "Something is broken"] as const;
/** Saves a message from the contact page and tells the admins. Nothing is posted publicly. */
export function submitContact(p: { name: string; email: string; topic: string; message: string }) {
  run("INSERT INTO contact_messages(name,email,topic,message,created_at) VALUES(?,?,?,?,?)", p.name, p.email || null, p.topic, p.message, now());
  notifyAdmins(`Contact message (${p.topic}) from ${p.name}${p.email ? ` <${p.email}>` : ""}: ${p.message.slice(0, 140)}${p.message.length > 140 ? "…" : ""}`, "/admin", false);
}

// ---- access: promote an existing account to admin / department member (admin only) ----
const DEPT_ROLE_ERR = "Only an admin can change access.";
function staffRow(r: Row) { return { id: r.id as number, name: r.name as string, email: r.email as string, role: r.role as string, departmentId: r.department_id as number | null, department: (r.dept as string) ?? null, isHead: !!r.is_head, branchId: r.branch_id as number | null, branch: (r.branch as string) ?? null }; }
const USER_SQL = "SELECT u.id,u.name,u.email,u.role,u.department_id,u.is_head,u.branch_id,d.name dept,b.name branch FROM users u LEFT JOIN departments d ON d.id=u.department_id LEFT JOIN branches b ON b.id=u.branch_id WHERE u.deleted_at IS NULL";
export function accessLookup(me: User, email: string) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  const r = one(`${USER_SQL} AND u.email=?`, email.trim().toLowerCase());
  if (!r) throw new HttpError(404, "No account with that email. Ask the person to sign up first.");
  return staffRow(r);
}
/** Live search while typing: accounts whose email or name contains the text. */
export function accessSearch(me: User, q: string) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  const t = q.trim().toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`); if (t.length < 1) return [];
  return all(`${USER_SQL} AND (lower(u.email) LIKE ? ESCAPE '\\' OR lower(u.name) LIKE ? ESCAPE '\\') ORDER BY (lower(u.email) LIKE ? ESCAPE '\\') DESC,u.email LIMIT 8`, `%${t}%`, `%${t}%`, `${t}%`).map(staffRow);
}
export function accessOverview(me: User) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  return {
    departments: all("SELECT d.id,d.name,d.handle,d.description,(SELECT COUNT(*) FROM users u WHERE u.department_id=d.id AND u.role='department' AND u.deleted_at IS NULL) staff,(SELECT u.email FROM users u WHERE u.department_id=d.id AND u.role='department' AND u.deleted_at IS NULL ORDER BY u.is_head DESC,u.id LIMIT 1) account,(SELECT u.id FROM users u WHERE u.department_id=d.id AND u.role='department' AND u.deleted_at IS NULL ORDER BY u.is_head DESC,u.id LIMIT 1) account_id,(SELECT u.name FROM users u WHERE u.department_id=d.id AND u.role='department' AND u.deleted_at IS NULL ORDER BY u.is_head DESC,u.id LIMIT 1) account_name FROM departments d WHERE d.is_general=0 ORDER BY d.name"),
    people: all(`${USER_SQL} AND u.role IN('admin','department') ORDER BY u.role,d.name,u.is_head DESC,u.name`).map(staffRow),
  };
}
export function setDepartmentDescription(me: User, id: number, description: string) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  if (!one("SELECT id FROM departments WHERE id=? AND is_general=0", id)) throw new HttpError(404, "Department not found.");
  run("UPDATE departments SET description=? WHERE id=?", description.trim(), id); audit(me, "department.describe", `dept ${id}`);
}
export type AccessChange = { userId: number; role: "admin" | "department" | "citizen"; departmentId?: number; newDepartment?: { name: string; handle?: string; description: string } };
export function setAccess(me: User, c: AccessChange) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  if (c.userId === me.id) throw new HttpError(400, "You cannot change your own access.");
  const u = one("SELECT id,name,email,role FROM users WHERE id=? AND deleted_at IS NULL", c.userId); if (!u) throw new HttpError(404, "Account not found.");
  return tx(() => {
    let deptId: number | null = null, branchId: number | null = null, head = 0, detail: string;
    if (c.role === "department") {
      if (c.newDepartment) {
        const n = c.newDepartment; if (one("SELECT id FROM departments WHERE lower(name)=lower(?)", n.name.trim())) throw new HttpError(400, "A department with that name already exists. Choose it from the list.");
        deptId = Number(run("INSERT INTO departments(name,handle,is_general,description) VALUES(?,?,0,?)", n.name.trim(), n.handle?.trim() || null, n.description.trim()).lastInsertRowid);
        head = 1; // one account per department: it acts as the whole department
        audit(me, "department.create", `${n.name.trim()} (dept ${deptId})`);
      } else {
        if (!c.departmentId || !one("SELECT id FROM departments WHERE id=? AND is_general=0", c.departmentId)) throw new HttpError(400, "Choose a department.");
        deptId = c.departmentId; head = 1;
        if (one("SELECT id FROM users WHERE department_id=? AND role='department' AND deleted_at IS NULL AND id<>?", deptId, c.userId)) throw new HttpError(400, "That department already has an account. Remove it first, or create a new department.");
      }
      detail = `${u.email} -> department ${deptId}`;
    } else detail = `${u.email} -> ${c.role}`;
    run("UPDATE users SET role=?,department_id=?,branch_id=?,is_head=? WHERE id=?", c.role, deptId, branchId, head, c.userId);
    audit(me, "access.set", detail);
    notify(c.userId, c.role === "admin" ? "You are now a Fixly admin." : c.role === "department" ? "You now handle complaints for a department. Open Complaints to start." : "Your access was changed to a citizen account.", c.role === "admin" ? "/admin" : c.role === "department" ? "/desk" : "/nearby", false);
    return accessLookup(me, u.email as string);
  });
}

// ---- admin dashboard: whole-app numbers, live ----
export function adminOverview(me: User) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  const n = (sql: string, ...p: (string | number | null)[]) => (one(sql, ...p)?.c as number) ?? 0;
  const DAY = 86400_000, wk = new Date(Date.now() - 7 * DAY).toISOString(), od = new Date(Date.now() - settings().overdueHours * 3600_000).toISOString();
  const open = "status IN('submitted','processing','reopened')";
  const group = (sql: string, ...p: (string | number | null)[]) => all(sql, ...p).map((r) => ({ label: (r.k as string) ?? "Unknown", n: r.n as number }));
  const WEEKS = 8, filed = Array(WEEKS).fill(0), fixed = Array(WEEKS).fill(0), starts: string[] = [];
  const bucket = (iso: string) => { const k = Math.floor((Date.now() - Date.parse(iso)) / (7 * DAY)); return k >= 0 && k < WEEKS ? WEEKS - 1 - k : -1; };
  for (let i = 0; i < WEEKS; i++) starts.push(new Date(Date.now() - (WEEKS - i) * 7 * DAY).toISOString());
  all("SELECT created_at,updated_at,status FROM complaints WHERE created_at>? OR (status='confirmed' AND updated_at>?)", starts[0], starts[0]).forEach((r) => {
    const a = bucket(r.created_at as string); if (a >= 0) filed[a]++;
    if (r.status === "confirmed") { const b = bucket(r.updated_at as string); if (b >= 0) fixed[b]++; }
  });
  return {
    at: now(),
    users: { total: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL"), citizens: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL AND role='citizen'"), department: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL AND role='department'"), admins: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL AND role='admin'"),
      verified: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL AND email_verified_at IS NOT NULL"), whatsapp: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL AND whatsapp_optin=1"), newWeek: n("SELECT COUNT(*) c FROM users WHERE deleted_at IS NULL AND created_at>?", wk), deleted: n("SELECT COUNT(*) c FROM deleted_accounts") },
    complaints: { total: n("SELECT COUNT(*) c FROM complaints"), open: n(`SELECT COUNT(*) c FROM complaints WHERE ${open}`), overdue: n(`SELECT COUNT(*) c FROM complaints WHERE ${open} AND created_at<?`, od), fixed: n("SELECT COUNT(*) c FROM complaints WHERE status='confirmed'"), newWeek: n("SELECT COUNT(*) c FROM complaints WHERE created_at>?", wk),
      today: n("SELECT COUNT(*) c FROM complaints WHERE created_at>=?", karachiDayStart().toISOString()), upvotes: n("SELECT COUNT(*) c FROM upvotes"), photos: n("SELECT COUNT(*) c FROM photos"), hidden: n("SELECT COUNT(*) c FROM complaints WHERE hidden=1"),
      avgDays: (one("SELECT ROUND(AVG(julianday(updated_at)-julianday(created_at)),1) c FROM complaints WHERE status='confirmed'")?.c as number | null) ?? null,
      byStatus: group("SELECT status k,COUNT(*) n FROM complaints GROUP BY status ORDER BY n DESC"), byCategory: group("SELECT category k,COUNT(*) n FROM complaints GROUP BY category ORDER BY n DESC"), bySeverity: group("SELECT severity k,COUNT(*) n FROM complaints GROUP BY severity"),
      byArea: group("SELECT a.name_en k,COUNT(*) n FROM complaints c JOIN areas a ON a.id=c.area_id GROUP BY a.id ORDER BY n DESC LIMIT 12"),
      weekly: starts.map((from, i) => ({ from, filed: filed[i], fixed: fixed[i] })) },
    departments: all(`SELECT d.id,d.name,(SELECT COUNT(*) FROM users u WHERE u.department_id=d.id AND u.role='department' AND u.deleted_at IS NULL) staff,(SELECT COUNT(*) FROM branches b WHERE b.department_id=d.id) branches,
      COUNT(c.id) received,SUM(c.${open.replace(/status/, "status")}) open,SUM(c.status='confirmed') fixed,SUM(c.${open} AND c.created_at<?) overdue,ROUND(AVG(CASE WHEN c.status='confirmed' THEN julianday(c.updated_at)-julianday(c.created_at) END),1) avgDays
      FROM departments d LEFT JOIN complaints c ON c.department_id=d.id WHERE d.is_general=0 GROUP BY d.id ORDER BY received DESC`.replace(/c\.status IN/g, "c.status IN"), od).map((r) => ({ id: r.id as number, name: r.name as string, staff: r.staff as number, branches: r.branches as number, received: r.received as number, open: (r.open as number) ?? 0, fixed: (r.fixed as number) ?? 0, overdue: (r.overdue as number) ?? 0, avgDays: r.avgDays as number | null })),
    queue: { reviews: n("SELECT COUNT(*) c FROM complaints WHERE status='admin_review'"), drafts: n("SELECT COUNT(*) c FROM x_drafts WHERE status='draft'"), awaitingReporter: n("SELECT COUNT(*) c FROM complaints WHERE status='marked_solved'"), messages: n("SELECT COUNT(*) c FROM contact_messages"), messagesWeek: n("SELECT COUNT(*) c FROM contact_messages WHERE created_at>?", wk), invites: n("SELECT COUNT(*) c FROM tokens WHERE kind='invite' AND used_at IS NULL AND expires_at>?", now()) },
    activity: all("SELECT a.action,a.detail,a.created_at,u.name actor FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 25").map((r) => ({ action: r.action as string, detail: r.detail as string, at: r.created_at as string, actor: (r.actor as string) ?? "System" })),
  };
}

// ---- activity log: everything that happens in the product, newest first (admin only) ----
export type ActivityKind = "complaint" | "status" | "account" | "admin" | "message" | "x";
export function activityFeed(me: User, limit = 400) {
  if (me.role !== "admin") throw new HttpError(403, DEPT_ROLE_ERR);
  const nice = (t: unknown) => String(t ?? "").replace(/_/g, " ");
  const out: { id: string; kind: ActivityKind; at: string; title: string; detail: string; actor: string; link: string | null }[] = [];
  const add = (kind: ActivityKind, id: string, at: unknown, title: string, detail: unknown, actor: unknown, link: string | null = null) => out.push({ id: `${kind}-${id}`, kind, at: at as string, title, detail: String(detail ?? ""), actor: (actor as string) || "System", link });
  all("SELECT c.id,c.title,c.category,c.created_at,u.name actor FROM complaints c LEFT JOIN users u ON u.id=c.reporter_id ORDER BY c.created_at DESC LIMIT ?", limit).forEach((r) => add("complaint", r.id as string, r.created_at, `${r.id} filed`, `${r.title} · ${r.category}`, r.actor, `/complaint/${r.id}`));
  all("SELECT e.id,e.complaint_id,e.role,e.from_status,e.to_status,e.reason,e.created_at,u.name actor,c.title FROM events e JOIN complaints c ON c.id=e.complaint_id LEFT JOIN users u ON u.id=e.actor_id WHERE e.from_status IS NOT NULL ORDER BY e.id DESC LIMIT ?", limit)
    .forEach((r) => add("status", String(r.id), r.created_at, `${r.complaint_id}: ${nice(r.from_status)} to ${nice(r.to_status)}`, [r.title, r.reason].filter(Boolean).join(" · "), r.actor ?? r.role, `/complaint/${r.complaint_id}`));
  all("SELECT a.id,a.action,a.detail,a.created_at,u.name actor FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT ?", limit).forEach((r) => add("admin", String(r.id), r.created_at, nice(r.action), r.detail, r.actor));
  all("SELECT id,name,role,created_at FROM users WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT ?", limit).forEach((r) => add("account", `u${r.id}`, r.created_at, `New ${r.role} account`, "", r.name));
  all("SELECT user_id,name,role,deleted_at FROM deleted_accounts ORDER BY deleted_at DESC LIMIT ?", limit).forEach((r) => add("account", `d${r.user_id}`, r.deleted_at, `${r.role ?? "User"} account deleted`, "", r.name));
  all("SELECT id,name,topic,message,created_at FROM contact_messages ORDER BY id DESC LIMIT ?", limit).forEach((r) => add("message", String(r.id), r.created_at, `Contact message: ${r.topic}`, String(r.message).slice(0, 160), r.name));
  all("SELECT id,complaint_id,status,created_at FROM x_drafts ORDER BY id DESC LIMIT ?", limit).forEach((r) => add("x", String(r.id), r.created_at, `X draft for ${r.complaint_id}`, `Status: ${r.status}`, "System", "/admin"));
  return out.filter((r) => r.at).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, limit);
}
