// End-to-end checks against a running server: node scripts/smoke.mjs [baseUrl]
import sharp from "sharp";
import { createHmac } from "node:crypto";
const B = process.argv[2] ?? "http://localhost:3000"; const PW = "fixly-test-2026";
let pass = 0, fail = 0; const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n}${c ? "" : "  " + x}`); };
class S { c = ""; async f(p, o = {}) { const r = await fetch(B + p, { ...o, headers: { ...(o.headers ?? {}), cookie: this.c, origin: B }, redirect: "manual" }); const sc = r.headers.getSetCookie?.() ?? []; if (sc.length) this.c = sc.map((x) => x.split(";")[0]).join("; "); const t = await r.text(); let j; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; }
  post(p, b) { return this.f(p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); }
  async login(e, code) { return this.post("/api/auth/login", { email: e, password: PW, code }); } }
const b32 = (s) => { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = ""; for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, "0"); const o = []; for (let i = 0; i + 8 <= bits.length; i += 8) o.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(o); };
const totp = (sec) => { const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000))); const h = createHmac("sha1", b32(sec)).update(buf).digest(); const o = h[19] & 15; return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0"); };
const png = (c) => sharp({ create: { width: 64, height: 64, channels: 3, background: c } }).png().toBuffer();
const form = async (o, n = 1) => { const f = new FormData(); Object.entries(o).forEach(([k, v]) => f.append(k, v)); for (let i = 0; i < n; i++) f.append("photos", new Blob([await png("#336")], { type: "image/png" }), `p${i}.png`); return f; };

const v = new S(); const cit = new S(); const cit2 = new S(); const dep = new S(); const dep2 = new S(); const adm = new S();
// P1 public privacy
const pub = await v.f("/api/complaints?lat=31.5383&lng=74.3203&radius=10");
ok("public list works", pub.s === 200 && pub.j.items.length > 5);
ok("P1 public response has no reporter fields", !/reporter_id|"email"|reporterId|ayesha/i.test(pub.t));
const det = await v.f("/api/complaints/FX-1001");
ok("P1 visitor detail has no reporter, photos or reasons", !/reporter_id|email|ayesha/i.test(det.t) && det.j.photos.length === 0);
ok("P3 visitor cannot fetch a photo", (await v.f("/api/photos/00000000-0000-0000-0000-000000000000")).s === 404);
ok("visitor cannot upvote", (await v.post("/api/complaints/FX-1001/upvote", {})).s === 401);
// P5 signup cannot set role
const su = new S(); const em = `t${Date.now()}@test.local`;
await su.post("/api/auth/signup", { name: "Test User", email: em, password: "longenough1", role: "admin" });
ok("P5 signup creates a citizen even if role=admin sent", (await su.f("/api/me")).j.user?.role === "citizen");
ok("P5 citizen cannot read admin data", (await su.f("/api/admin")).s === 403);
// admin logs in with email and password only
ok("admin login with password works", (await adm.login("admin@fixly.test")).j?.ok === true);
await cit.login("ayesha@fixly.test"); await cit2.login("bilal@fixly.test"); await dep.login("wasa.head@fixly.test"); await dep2.login("lesco.head@fixly.test");
// report
const bad = await cit.f("/api/complaints", { method: "POST", body: await form({ title: "Lamp post leaning over the road", description: "it may fall", category: "Electricity", severity: "High", lat: "31.62", lng: "74.50" }, 0) });
ok("R: report with no photo works (photos are optional)", bad.s === 201, bad.t);
const four = await cit.f("/api/complaints", { method: "POST", body: await form({ title: "Drain blocked outside the school", description: "water everywhere", category: "Water & sewerage", severity: "High", lat: "31.60", lng: "74.40" }, 4) });
ok("R: more than 3 photos refused", four.s === 400);
const fake = new FormData(); ["title", "description", "category", "severity", "lat", "lng"].forEach((k, i) => fake.append(k, ["Drain blocked far away", "x", "Water & sewerage", "High", "31.60", "74.40"][i])); fake.append("photos", new Blob(["not an image"], { type: "image/jpeg" }), "a.jpg");
ok("P4 renamed non-image refused", (await cit.f("/api/complaints", { method: "POST", body: fake })).s === 400);
const made = await cit.f("/api/complaints", { method: "POST", body: await form({ title: "Drain blocked far away", description: "Water everywhere, please help", category: "Water & sewerage", severity: "High", lat: "31.60", lng: "74.40" }, 3) });
ok("R: report with 3 photos works", made.s === 201, made.t); const id = made.j?.id;
const mine = await cit.f(`/api/complaints/${id}`);
ok("reporter sees own photos", mine.j.photos.length === 3);
const ph = await cit.f(`/api/photos/${mine.j.photos[0].id}`); ok("reporter can fetch photo", ph.s === 200 && ph.t.length > 100);
ok("P3 other citizen cannot fetch photo", (await cit2.f(`/api/photos/${mine.j.photos[0].id}`)).s === 404);
ok("P3 other department cannot fetch photo", (await dep2.f(`/api/photos/${mine.j.photos[0].id}`)).s === 404);
ok("P3 assigned department can fetch photo", (await dep.f(`/api/photos/${mine.j.photos[0].id}`)).s === 200);
const dv = await dep.f(`/api/complaints/${id}`); ok("P1 department detail hides reporter", !/reporter|ayesha|email/i.test(JSON.stringify({ ...dv.j, isReporter: undefined })) || dv.j.reporter === undefined);
ok("P2 other department cannot change it", (await dep2.post(`/api/complaints/${id}/transition`, { to: "processing" })).s === 403);
// F4 own upvote, upvote once
ok("F4 cannot upvote own", (await cit.post(`/api/complaints/${id}/upvote`, {})).s === 400);
const u1 = await cit2.post(`/api/complaints/${id}/upvote`, {}); ok("upvote counts", u1.j?.votes === 1 && u1.j.upvoted);
const [x, y] = await Promise.all([cit2.post(`/api/complaints/${id}/upvote`, {}), cit2.post(`/api/complaints/${id}/upvote`, {})]); const after = (await v.f(`/api/complaints/${id}`)).j.votes;
ok("S6 simultaneous upvotes keep one-vote rule (0 or 1)", after <= 1, `votes=${after}`);
// S1/S2 state machine
ok("S1 citizen cannot mark solved", (await cit.post(`/api/complaints/${id}/transition`, { to: "marked_solved", note: "done" })).s !== 200);
ok("S1 system transition cannot be requested", (await adm.post(`/api/complaints/${id}/transition`, { to: "admin_review" })).s === 400);
ok("department starts processing", (await dep.post(`/api/complaints/${id}/transition`, { to: "processing" })).s === 200);
ok("S2 solve without note/photo refused", (await dep.post(`/api/complaints/${id}/transition`, { to: "marked_solved" })).s === 400);
const af = new FormData(); af.append("photo", new Blob([await png("#3a6")], { type: "image/png" }), "after.png");
ok("department uploads after-photo", (await dep.f(`/api/complaints/${id}/photos`, { method: "POST", body: af })).s === 201);
ok("withdraw refused once processed", (await cit.post(`/api/complaints/${id}/transition`, { to: "withdrawn" })).s === 400);
ok("solve with note + photo works", (await dep.post(`/api/complaints/${id}/transition`, { to: "marked_solved", note: "Cleared and re-laid the pipe." })).s === 200);
ok("only the reporter can confirm", (await cit2.post(`/api/complaints/${id}/transition`, { to: "confirmed" })).s === 403);
ok("C2 reporter confirms", (await cit.post(`/api/complaints/${id}/transition`, { to: "confirmed" })).j?.status === "confirmed");
ok("confirmed cannot be changed again", (await cit.post(`/api/complaints/${id}/transition`, { to: "reopened" })).s === 400);
const tl = (await cit.f(`/api/complaints/${id}`)).j.events; ok("C1 timeline has every event", tl.length === 4, JSON.stringify(tl.map((e) => e.to)));
// reject needs reason, third rejection -> admin review + X draft
const m2 = await cit.f("/api/complaints", { method: "POST", body: await form({ title: "Garbage near the gate", description: "Uncollected", category: "Garbage", severity: "Medium", lat: "31.60", lng: "74.40", confirmNotDuplicate: "1" }) }); const id2 = m2.j.id;
const waste = new S(); await waste.login("waste@fixly.test");
ok("S2 reject without reason refused", (await waste.post(`/api/complaints/${id2}/transition`, { to: "rejected" })).s === 400);
for (let i = 0; i < 3; i++) { await waste.post(`/api/complaints/${id2}/transition`, { to: "rejected", reason: "Not ours" }); if (i < 2) await cit.post(`/api/complaints/${id2}/transition`, { to: "reopened" }); }
const d2 = (await adm.f(`/api/complaints/${id2}`)).j; ok("S3 third rejection goes to admin review", d2.status === "admin_review", d2.status);
const q = (await adm.f("/api/admin")).j; ok("S3 creates one X draft", q.drafts.filter((x) => x.complaint_id === id2).length === 1);
ok("admin sees reporter identity", !!d2.reporter?.email);
ok("X1 cannot mark posted before approval", (await adm.f(`/api/admin/drafts/${q.drafts.find((x) => x.complaint_id === id2).id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "posted", url: "https://x.com/a/status/1" }) })).s === 400);
ok("admin upholds rejection (final)", (await adm.post(`/api/complaints/${id2}/transition`, { to: "rejected", reason: "Upheld" })).j?.status === "rejected");
ok("final rejection cannot be raised again", (await cit.post(`/api/complaints/${id2}/transition`, { to: "reopened" })).s === 400);
// S5 daily limit
let last; for (let i = 0; i < 6; i++) last = await cit2.f("/api/complaints", { method: "POST", body: await form({ title: `Limit test number ${i}`, description: "x", category: "Roads", severity: "Low", lat: "31.52", lng: "74.20", confirmNotDuplicate: "1" }) });
ok("S5 sixth complaint in a day refused", last.s === 429, String(last.s));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
