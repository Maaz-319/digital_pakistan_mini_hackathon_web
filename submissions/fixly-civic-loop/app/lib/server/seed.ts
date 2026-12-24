import type { DatabaseSync } from "node:sqlite";
import { scryptSync, randomBytes } from "node:crypto";
import { haversineKm } from "../rules";

export const SEED_PASSWORD = "fixly-test-2026"; // sample accounts only; made-up people
export const SEED_TOTP_SECRET = "JBSWY3DPEHPK3PXP"; // sample admin only
const hash = (p: string) => { const s = randomBytes(16).toString("hex"); return `${s}:${scryptSync(p, s, 64).toString("hex")}`; };
const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export function seed(d: DatabaseSync) {
  const dep = d.prepare("INSERT INTO departments(id,name,handle,is_general) VALUES(?,?,?,?)");
  [[1, "General Department", "", 1], [2, "WASA", "@WASA", 0], [3, "LESCO", "@LESCO", 0], [4, "EPA Punjab", "@EPA", 0], [5, "Waste Management", "@Waste", 0], [6, "LDA Roads", "@LDA", 0]].forEach((r) => dep.run(...(r as [number, string, string, number])));
  const usr = d.prepare("INSERT INTO users(id,email,name,pass_hash,role,department_id,totp_secret,created_at,email_verified_at) VALUES(?,?,?,?,?,?,?,?,?)");
  const h = hash(SEED_PASSWORD);
  const U: [number, string, string, string, number | null, string | null][] = [
    [1, "admin@fixly.test", "Admin", "admin", null, SEED_TOTP_SECRET],
    [2, "general@fixly.test", "General Desk", "department", 1, null], [3, "wasa@fixly.test", "WASA Ichhra Branch", "department", 2, null],
    [4, "lesco@fixly.test", "LESCO Township Branch", "department", 3, null], [5, "waste@fixly.test", "Waste Mgmt Branch", "department", 5, null],
    [6, "roads@fixly.test", "LDA Roads Branch", "department", 6, null], [7, "epa@fixly.test", "EPA Branch", "department", 4, null],
    [20, "wasa.head@fixly.test", "WASA Head", "department", 2, null], [21, "lesco.head@fixly.test", "LESCO Head", "department", 3, null],
    [10, "ayesha@fixly.test", "Ayesha", "citizen", null, null], [11, "bilal@fixly.test", "Bilal", "citizen", null, null],
    [12, "sana@fixly.test", "Sana", "citizen", null, null], [13, "hamza@fixly.test", "Hamza", "citizen", null, null],
    [14, "noor@fixly.test", "Noor", "citizen", null, null], [15, "imran@fixly.test", "Imran", "citizen", null, null], [16, "zara@fixly.test", "Zara", "citizen", null, null], [17, "usman@fixly.test", "Usman", "citizen", null, null],
  ];
  U.forEach(([id, email, name, role, dept, totp]) => usr.run(id, email, name, h, role, dept, totp, ago(24 * 60), ago(24 * 60)));
  const area = d.prepare("INSERT INTO areas(id,name_en,lat,lng) VALUES(?,?,?,?)");
  [[1, "Ichhra", 31.5383, 74.3203], [2, "Samanabad", 31.5497, 74.2989], [3, "Township", 31.4697, 74.3036], [4, "Gulberg", 31.5204, 74.3587], [5, "Model Town", 31.4833, 74.3167]].forEach((r) => area.run(...(r as [number, string, string, number, number])));
  const set = d.prepare("INSERT INTO settings(key,value) VALUES(?,?)");
  [["daily_limit", "5"], ["overdue_hours", "72"], ["answer_hours", "72"], ["overdue_upvotes", "25"], ["fast_timers", "0"]].forEach(([k, v]) => set.run(k, v));

  const ins = d.prepare(`INSERT INTO complaints(id,seq,title,description,category,severity,lat,lng,area_id,status,reporter_id,department_id,created_at,updated_at,solved_at,rejected_count,reopen_count,ever_processed,solve_note) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const ev = d.prepare("INSERT INTO events(complaint_id,actor_id,role,from_status,to_status,reason,created_at) VALUES(?,?,?,?,?,?,?)");
  const up = d.prepare("INSERT OR IGNORE INTO upvotes(user_id,complaint_id) VALUES(?,?)");
  type S = [string, string, string, string, string, number, number, number, number, string, number, number, number, number, number, string?];
  // id,title,desc,cat,sev,lat,lng,area,reporter,status,dept,hoursAgo,rejected,reopen,upvoters,solveNote
  const C: S[] = [
    ["Sewage overflowing at main drain", "The drain outside the main market overflows every evening. The smell reaches the school gate and children walk through it.", "Water & sewerage", "High", 31.5388, 74.3208, 1, 10, "processing", 2, 96, 0, 0, 3] as never,
    ["Garbage burning behind the school", "Rubbish is burned every morning behind the boundary wall. The smoke drifts into classrooms.", "Garbage", "Medium", 31.5412, 74.3250, 1, 11, "processing", 5, 30, 0, 0, 2] as never,
    ["Deep pothole at the chowk", "A pothole about 30 cm deep at the roundabout. Two motorbikes have slipped this week.", "Roads", "Medium", 31.5470, 74.3010, 2, 12, "submitted", 6, 6, 0, 0, 1] as never,
    ["Street lights off on Block C", "Six lights on Block C have been dark for two weeks. The lane is unsafe after maghrib.", "Electricity", "Medium", 31.4701, 74.3040, 3, 10, "marked_solved", 3, 52, 0, 0, 2, "Replaced six lamps and the fuse box. Tested at dusk."] as never,
    ["Open manhole cover near the park", "The cover was missing. A crew replaced it.", "Water & sewerage", "High", 31.5360, 74.3190, 1, 13, "confirmed", 2, 220, 0, 0, 4, "New cover fitted."] as never,
    ["Broken water pipe flooding the lane", "Patched once, leaking again within two days.", "Water & sewerage", "High", 31.5500, 74.2980, 2, 10, "reopened", 2, 80, 0, 1, 3] as never,
    ["Garbage pile near the park gate", "Not collected for nine days.", "Garbage", "Medium", 31.4840, 74.3170, 5, 12, "rejected", 5, 60, 1, 0, 1] as never,
    ["Smoke from a factory chimney at night", "Thick smoke every night after 11 pm.", "Smog & burning", "High", 31.5210, 74.3590, 4, 13, "submitted", 4, 20, 0, 0, 2] as never,
    ["Gas smell on Street 4", "Strong smell near the meter box since morning.", "Gas", "Urgent", 31.5390, 74.3220, 1, 11, "submitted", 1, 3, 0, 0, 1] as never,
    ["Street light flickering at Gulberg main", "Flickers all night.", "Electricity", "Low", 31.5200, 74.3580, 4, 12, "processing", 3, 40, 0, 0, 0] as never,
    ["Overflowing drain, Model Town block B", "Drain blocked after rain.", "Water & sewerage", "Medium", 31.4830, 74.3160, 5, 10, "confirmed", 2, 300, 0, 0, 5, "Cleared the blockage."] as never,
    ["Open drain beside the road", "Uncovered drain, a child nearly fell.", "Water & sewerage", "High", 31.5180, 74.3550, 4, 11, "admin_review", 2, 140, 3, 0, 4] as never,
  ];
  C.forEach((c, i) => {
    const a = c as unknown as [string, string, string, string, number, number, number, number, string, number, number, number, number, number, string?];
    const [title, desc, cat, sev, lat, lng, areaId, rep, status, dept, hrs, rej, reo, voters, note] = a;
    const id = `FX-${1001 + i}`; const created = ago(hrs);
    const everProc = ["processing", "marked_solved", "confirmed", "reopened", "admin_review", "rejected"].includes(status) ? 1 : 0;
    const solvedAt = ["marked_solved", "confirmed"].includes(status) ? ago(Math.min(hrs - 1, status === "marked_solved" ? 2 : hrs / 2)) : null;
    ins.run(id, 1001 + i, title, desc, cat, sev, lat, lng, areaId, status, rep, dept, created, ago(Math.max(1, hrs / 3)), solvedAt, rej, reo, everProc, note ?? null);
    ev.run(id, rep, "citizen", null, "submitted", null, created);
    if (everProc) ev.run(id, 3, "department", "submitted", "processing", null, ago(hrs - 2));
    if (solvedAt) ev.run(id, 3, "department", "processing", "marked_solved", note ?? null, solvedAt);
    if (status === "confirmed") ev.run(id, rep, "citizen", "marked_solved", "confirmed", null, ago(hrs / 3));
    if (status === "rejected") ev.run(id, 5, "department", "processing", "rejected", "Outside our collection route.", ago(hrs / 2));
    if (status === "reopened") ev.run(id, rep, "citizen", "marked_solved", "reopened", "Leaking again.", ago(hrs / 4));
    if (status === "admin_review") ev.run(id, null, "system", "rejected", "admin_review", "Third rejection", ago(hrs / 5));
    [10, 11, 12, 13, 14, 15, 16, 17].filter((u) => u !== rep).slice(0, voters).forEach((u) => up.run(u, id));
  });
  d.prepare("INSERT INTO x_drafts(complaint_id,text,status,created_at) VALUES(?,?,?,?)").run("FX-1012", "Open drain beside a road in Gulberg has been rejected three times. @WASA, please respond.", "draft", ago(20));
  d.prepare("INSERT INTO notifications(user_id,text,link,created_at) VALUES(?,?,?,?)").run(10, "LESCO marked 'Street lights off on Block C' as solved. Is it really fixed?", "/complaint/FX-1004", ago(2));
}

/** Branches per department, sample staff and heads attached to them, and the nearest branch for existing complaints. Safe to run once on an older database. */
export function seedBranches(d: DatabaseSync) {
  const b = d.prepare("INSERT INTO branches(id,department_id,name,lat,lng) VALUES(?,?,?,?,?)");
  const B: [number, number, string, number, number][] = [
    [1, 1, "General HQ", 31.5497, 74.3436],
    [2, 2, "WASA Ichhra Branch", 31.5383, 74.3203], [3, 2, "WASA Township Branch", 31.4697, 74.3036], [4, 2, "WASA Gulberg Branch", 31.5204, 74.3587],
    [5, 3, "LESCO Township Branch", 31.4697, 74.3036], [6, 3, "LESCO Samanabad Branch", 31.5497, 74.2989], [7, 3, "LESCO Model Town Branch", 31.4833, 74.3167],
    [8, 4, "EPA Lahore Office", 31.5204, 74.34],
    [9, 5, "Waste Ichhra Depot", 31.54, 74.323], [10, 5, "Waste Model Town Depot", 31.4833, 74.3167],
    [11, 6, "Roads Samanabad Office", 31.5497, 74.2989], [12, 6, "Roads Gulberg Office", 31.5204, 74.3587],
  ];
  B.forEach((r) => b.run(...r));
  const set = d.prepare("UPDATE users SET branch_id=?,is_head=? WHERE email=?");
  set.run(2, 0, "wasa@fixly.test"); set.run(5, 0, "lesco@fixly.test"); set.run(9, 0, "waste@fixly.test"); set.run(11, 0, "roads@fixly.test"); set.run(8, 0, "epa@fixly.test");
  set.run(null, 1, "wasa.head@fixly.test"); set.run(null, 1, "lesco.head@fixly.test");
  const cs = d.prepare("SELECT id,department_id,lat,lng FROM complaints WHERE branch_id IS NULL").all() as { id: string; department_id: number; lat: number; lng: number }[];
  for (const c of cs) {
    const near = B.filter((x) => x[1] === c.department_id).sort((x, y) => haversineKm(c.lat, c.lng, x[3], x[4]) - haversineKm(c.lat, c.lng, y[3], y[4]))[0];
    if (near) d.prepare("UPDATE complaints SET branch_id=? WHERE id=?").run(near[0], c.id);
  }
}

/**
 * Sample top-up: ~100 made-up Lahore complaints spread over the last 30 days, so the public numbers have something to show.
 * Every title is invented and every reporter is a sample account. Runs once per database (flag in settings) and never touches real rows.
 * The busiest area in the last 7 days is not fixed: it follows from the weights below plus whatever people file afterwards.
 */
/** Adds the gas department and moves the made-up gas complaints to it. Safe to run on every start; leaves real complaints alone. */
export function ensureGasDepartment(d: DatabaseSync) {
  if (!d.prepare("SELECT 1 FROM departments WHERE id=1").get()) return;
  d.prepare("INSERT OR IGNORE INTO departments(id,name,handle,is_general) VALUES(7,'SNGPL Gas','@SNGPL',0)").run();
  d.prepare("UPDATE complaints SET department_id=7 WHERE category='Gas' AND department_id=1 AND description LIKE 'Sample complaint:%'").run();
}

/** A realistic set of notifications for the sample accounts, some read and some not. Added once; real data is never touched. */
export function ensureSampleNotifications(d: DatabaseSync) {
  if (d.prepare("SELECT 1 FROM settings WHERE key='sample_notifs_seeded'").get()) return;
  const ay = d.prepare("SELECT id FROM users WHERE email='ayesha@fixly.test'").get() as { id: number } | undefined; if (!ay) return;
  const cs = d.prepare("SELECT id,title FROM complaints WHERE reporter_id=? ORDER BY created_at DESC LIMIT 12").all(ay.id) as { id: string; title: string }[];
  const ins = d.prepare("INSERT INTO notifications(user_id,text,link,read,created_at) VALUES(?,?,?,?,?)");
  const at = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();
  const msgs: [string, number, number][] = [ // text template, unread (1) or read (0), minutes ago
    ["WASA marked '{t}' as solved. Is it really fixed?", 1, 12], ["LESCO started work on '{t}'.", 1, 45], ["'{t}' now has 12 upvotes from neighbours.", 1, 95],
    ["Waste Management accepted '{t}'.", 1, 190], ["'{t}' is overdue. We told the department again.", 1, 320], ["LDA Roads added a note to '{t}'.", 1, 540], ["WASA redirected '{t}' to another department.", 1, 800],
    ["Your report '{t}' was received.", 0, 1500], ["EPA Punjab accepted '{t}'.", 0, 2200], ["'{t}' was confirmed fixed. Thank you!", 0, 3300], ["'{t}' now has 5 upvotes from neighbours.", 0, 4300], ["Your report '{t}' was received.", 0, 5200],
  ];
  d.exec("BEGIN");
  msgs.forEach(([m, unread, mins], i) => { const c = cs[i % Math.max(cs.length, 1)]; if (!c) return; ins.run(ay.id, m.replace("{t}", c.title), `/complaint/${c.id}`, unread ? 0 : 1, at(mins)); });
  const staff = (email: string, rows: [string, number, number][]) => { const u = d.prepare("SELECT id FROM users WHERE email=?").get(email) as { id: number } | undefined; if (!u) return; rows.forEach(([t, unread, mins]) => ins.run(u.id, t, "/desk", unread ? 0 : 1, at(mins))); };
  staff("wasa.head@fixly.test", [["New complaint assigned: Broken water pipe flooding the lane.", 1, 20], ["A complaint is about to become overdue.", 1, 130], ["The reporter confirmed a repair as fixed.", 0, 1800]]);
  staff("admin@fixly.test", [["A complaint needs a review.", 1, 35], ["Contact message from a citizen.", 1, 160], ["A department answered a reopened complaint.", 0, 2500]]);
  d.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('sample_notifs_seeded','1')").run(); d.exec("COMMIT");
}

/** Adds drawn sample photos (see samplephotos.ts) to the made-up complaints and to the sample citizen's complaints. Added once. */
export function ensureSamplePhotos(d: DatabaseSync) {
  if (d.prepare("SELECT 1 FROM settings WHERE key='sample_photos_seeded'").get()) return;
  const ay = d.prepare("SELECT id FROM users WHERE email='ayesha@fixly.test'").get() as { id: number } | undefined; if (!ay) return;
  const rows = d.prepare("SELECT id,category,status FROM complaints WHERE reporter_id=? OR description LIKE 'Sample complaint:%' ORDER BY created_at DESC LIMIT 60").all(ay.id) as { id: string; category: string; status: string }[];
  const ins = d.prepare("INSERT OR IGNORE INTO photos(id,complaint_id,kind,file,created_at) VALUES(?,?,?,?,?)"); const t = new Date().toISOString();
  d.exec("BEGIN");
  rows.forEach((c, i) => {
    if (d.prepare("SELECT 1 FROM photos WHERE complaint_id=?").get(c.id)) return;
    const before = 1 + (i % 3); for (let k = 0; k < before; k++) ins.run(`sample-${c.id}-b${k}`, c.id, "before", `sample:${c.category}-before-${(i + k) % 3}`, t);
    if (c.status === "marked_solved" || c.status === "confirmed") ins.run(`sample-${c.id}-a0`, c.id, "after", `sample:${c.category}-after-${i % 3}`, t);
  });
  d.prepare("INSERT OR REPLACE INTO settings(key,value) VALUES('sample_photos_seeded','1')").run(); d.exec("COMMIT");
}

export function seedLahoreSample(d: DatabaseSync) {
  ensureGasDepartment(d);
  if (d.prepare("SELECT 1 FROM settings WHERE key='lahore_sample_seeded'").get()) return;
  if (!d.prepare("SELECT 1 FROM users WHERE id=10").get()) return; // sample accounts absent: nothing to attach to
  let s = 20260101; const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
  const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
  const AREAS: [number, string, number, number][] = [[6, "DHA", 31.4797, 74.3911], [7, "Johar Town", 31.4697, 74.2728], [8, "Shadman", 31.5413, 74.3318], [9, "Faisal Town", 31.4885, 74.3055], [10, "Wapda Town", 31.4349, 74.2617], [11, "Iqbal Town", 31.5120, 74.2886], [12, "Cantt", 31.5155, 74.3739], [13, "Anarkali", 31.5667, 74.3092]];
  const ai = d.prepare("INSERT OR IGNORE INTO areas(id,name_en,lat,lng) VALUES(?,?,?,?)"); AREAS.forEach((a) => ai.run(...a));
  const areas = d.prepare("SELECT id,name_en,lat,lng FROM areas").all() as { id: number; name_en: string; lat: number; lng: number }[];
  const recent: Record<string, number> = { "Johar Town": 5, Gulberg: 3, Ichhra: 2, DHA: 2 }; // extra weight for the last 7 days
  const T: Record<string, string[]> = {
    "Water & sewerage": ["Sewage overflowing on the main street", "Broken water pipe flooding the lane", "Drain blocked after rain", "No water supply for three days", "Open manhole near the school"],
    Garbage: ["Garbage pile not collected for a week", "Rubbish dumped at the street corner", "Overflowing bins near the market", "Burning waste beside the park"],
    Roads: ["Deep pothole at the roundabout", "Broken road surface after repairs", "Missing speed-breaker markings", "Footpath tiles broken and unsafe"],
    Electricity: ["Street lights off for two weeks", "Hanging wire near the lane", "Transformer sparking at night", "Pole leaning after the storm"],
    "Smog & burning": ["Smoke from a chimney at night", "Tyres burned behind the workshop", "Dust cloud from a construction site"],
    Gas: ["Gas smell near the meter box", "Low gas pressure for days"],
  };
  const DEPT: Record<string, number> = { "Water & sewerage": 2, Garbage: 5, Roads: 6, Electricity: 3, "Smog & burning": 4, Gas: 7 };
  const cats = Object.keys(T); const catW = [5, 4, 3, 3, 2, 1].flatMap((w, i) => Array(w).fill(cats[i]));
  const maxSeq = (d.prepare("SELECT COALESCE(MAX(seq),1000) m FROM complaints").get() as { m: number }).m;
  const branches = d.prepare("SELECT id,department_id,lat,lng FROM branches").all() as { id: number; department_id: number; lat: number; lng: number }[];
  const ins = d.prepare(`INSERT INTO complaints(id,seq,title,description,category,severity,lat,lng,area_id,status,reporter_id,department_id,branch_id,created_at,updated_at,solved_at,rejected_count,reopen_count,ever_processed,solve_note) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const ev = d.prepare("INSERT INTO events(complaint_id,actor_id,role,from_status,to_status,reason,created_at) VALUES(?,?,?,?,?,?,?)");
  const up = d.prepare("INSERT OR IGNORE INTO upvotes(user_id,complaint_id) VALUES(?,?)");
  const hoursFor = (week: boolean) => week ? 1 + rnd() * 160 : 170 + rnd() * 540; // inside / before the last 7 days
  const N = 100;
  for (let i = 0; i < N; i++) {
    const wk = i < 34; // about a third in the last 7 days
    const pool = areas.flatMap((a) => Array(1 + (wk ? (recent[a.name_en] ?? 0) : 0)).fill(a));
    const a = pick(pool); const cat = pick(catW); const hrs = hoursFor(wk);
    const age = hrs / 24; const r = rnd();
    const status = age < 1 ? (r < 0.7 ? "submitted" : "processing")
      : age < 7 ? (r < 0.25 ? "submitted" : r < 0.65 ? "processing" : r < 0.8 ? "marked_solved" : r < 0.93 ? "confirmed" : "reopened")
      : (r < 0.5 ? "confirmed" : r < 0.62 ? "processing" : r < 0.72 ? "marked_solved" : r < 0.8 ? "closed_by_admin" : r < 0.88 ? "reopened" : r < 0.94 ? "rejected" : "submitted");
    const sev = cat === "Gas" ? "Urgent" : pick(["Low", "Medium", "Medium", "High"]);
    const dept = DEPT[cat]; const lat = a.lat + (rnd() - 0.5) * 0.008; const lng = a.lng + (rnd() - 0.5) * 0.008;
    const near = branches.filter((b) => b.department_id === dept).sort((x, y) => haversineKm(lat, lng, x.lat, x.lng) - haversineKm(lat, lng, y.lat, y.lng))[0];
    const rep = 10 + Math.floor(rnd() * 8); const id = `FX-${maxSeq + 1 + i}`;
    const proc = status !== "submitted" ? 1 : 0; const created = ago(hrs);
    const solved = ["marked_solved", "confirmed", "closed_by_admin"].includes(status) ? ago(Math.max(0.5, hrs / 2)) : null;
    ins.run(id, maxSeq + 1 + i, pick(T[cat]), "Sample complaint: made up for the sample data set.", cat, sev, lat, lng, a.id, status, rep, dept, near?.id ?? null, created, ago(Math.max(0.5, hrs / 3)), solved, status === "rejected" ? 1 : 0, status === "reopened" ? 1 : 0, proc, solved ? "Repair done and photographed." : null);
    ev.run(id, rep, "citizen", null, "submitted", null, created);
    if (proc) ev.run(id, 3, "department", "submitted", "processing", null, ago(Math.max(0.2, hrs - 2)));
    if (solved) ev.run(id, 3, "department", "processing", "marked_solved", "Repair done.", solved);
    if (status === "confirmed") ev.run(id, rep, "citizen", "marked_solved", "confirmed", null, ago(Math.max(0.2, hrs / 3)));
    if (status === "closed_by_admin") ev.run(id, 1, "admin", "marked_solved", "closed_by_admin", "No answer after 72 hours", ago(Math.max(0.2, hrs / 3)));
    if (status === "reopened") ev.run(id, rep, "citizen", "marked_solved", "reopened", "Still broken.", ago(Math.max(0.2, hrs / 4)));
    if (status === "rejected") ev.run(id, 3, "department", "processing", "rejected", "Outside our area.", ago(Math.max(0.2, hrs / 2)));
    const votes = Math.floor(rnd() * 6); [10, 11, 12, 13, 14, 15, 16, 17].filter((u) => u !== rep).slice(0, votes).forEach((u) => up.run(u, id));
  }
  d.prepare("INSERT INTO settings(key,value) VALUES('lahore_sample_seeded','1')").run();
}
