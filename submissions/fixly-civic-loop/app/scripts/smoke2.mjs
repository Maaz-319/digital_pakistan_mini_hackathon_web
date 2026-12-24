// Accounts, email, branches, invites, deletion. Needs the same data dir the server uses:
//   FIXLY_DATA_DIR=/tmp/x node scripts/smoke2.mjs http://localhost:3114
import sharp from "sharp";
import { createHmac } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
const B = process.argv[2] ?? "http://localhost:3000"; const DIR = process.env.FIXLY_DATA_DIR ?? "./data"; const PW = "fixly-test-2026";
let pass = 0, fail = 0; const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n}${c ? "" : "  " + x}`); };
class S { c = ""; async f(p, o = {}) { const r = await fetch(B + p, { ...o, headers: { ...(o.headers ?? {}), cookie: this.c, origin: B }, redirect: "manual" }); const sc = r.headers.getSetCookie?.() ?? []; if (sc.length) this.c = sc.map((x) => x.split(";")[0]).join("; "); const t = await r.text(); let j; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; }
  post(p, b, m = "POST") { return this.f(p, { method: m, headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); } }
const mails = () => readdirSync(path.join(DIR, "outbox")).sort().map((f) => readFileSync(path.join(DIR, "outbox", f), "utf8"));
const linkFor = (to, kind) => { const m = mails().filter((x) => x.startsWith(`To: ${to}\n`)).reverse().find((x) => x.includes(`/${kind}?token=`)); return m?.match(new RegExp(`/${kind}\\?token=([a-f0-9]+)`))?.[1]; };
const png = (c) => sharp({ create: { width: 64, height: 64, channels: 3, background: c } }).png().toBuffer();
const form = async (o) => { const f = new FormData(); Object.entries(o).forEach(([k, v]) => f.append(k, v)); f.append("photos", new Blob([await png("#336")], { type: "image/png" }), "p.png"); return f; };
const b32 = (s) => { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = ""; for (const c of s) bits += A.indexOf(c).toString(2).padStart(5, "0"); const o = []; for (let i = 0; i + 8 <= bits.length; i += 8) o.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(o); };
const totp = (sec) => { const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000))); const h = createHmac("sha1", b32(sec)).update(buf).digest(); const o = h[19] & 15; return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0"); };

const u = new S(); const email = `new${Date.now()}@test.local`;
// email verification
await u.post("/api/auth/signup", { name: "New Person", email, password: "firstpass123" });
ok("signup starts unverified", (await u.f("/api/me")).j.user?.verified === false);
const rep = (await form({ title: "Sewage overflow near Township market", description: "Drain overflowing", category: "Water & sewerage", severity: "High", lat: "31.4697", lng: "74.3036" }));
ok("unverified cannot report", (await u.f("/api/complaints", { method: "POST", body: rep })).s === 403);
ok("unverified cannot upvote", (await u.post("/api/complaints/FX-1001/upvote", {})).s === 403);
const vt = linkFor(email, "verify"); ok("verification mail was written", !!vt);
ok("bad verify token refused", (await u.post("/api/auth/verify", { token: "a".repeat(64) })).s === 400);
ok("verify works", (await u.post("/api/auth/verify", { token: vt })).s === 200);
ok("verify token cannot be reused", (await u.post("/api/auth/verify", { token: vt })).s === 400);
ok("now verified", (await u.f("/api/me")).j.user?.verified === true);
// routing by branch
const r1 = await u.f("/api/complaints", { method: "POST", body: await form({ title: "Sewage overflow near Township market", description: "Drain overflowing", category: "Water & sewerage", severity: "High", lat: "31.4697", lng: "74.3036" }) });
ok("verified user can report", r1.s === 200 || r1.s === 201, r1.t); const id = r1.j?.id;
const wasa = new S(), head = new S(); await wasa.post("/api/auth/login", { email: "wasa@fixly.test", password: PW }); await head.post("/api/auth/login", { email: "wasa.head@fixly.test", password: PW });
ok("Ichhra branch staff do not get a Township complaint", !(await wasa.f("/api/desk")).j.items.some((c) => c.id === id));
ok("department head sees it", (await head.f("/api/desk")).j.items.some((c) => c.id === id));
ok("other branch cannot act on it", (await wasa.post(`/api/complaints/${id}/transition`, { to: "processing" })).s === 403);
ok("head can act on it", (await head.post(`/api/complaints/${id}/transition`, { to: "processing" })).s === 200);
const tw = new S(); const stEmail = `staff${Date.now()}@test.local`;
// invites
ok("branch staff cannot invite", (await wasa.post("/api/invites", { email: stEmail, departmentId: 2, branchId: 3 })).s === 403);
ok("head cannot invite another department", (await head.post("/api/invites", { email: stEmail, departmentId: 3, branchId: 5 })).s === 403);
ok("head cannot invite a head", (await head.post("/api/invites", { email: stEmail, departmentId: 2, head: true })).s === 403);
ok("head cannot use another department's branch", (await head.post("/api/invites", { email: stEmail, departmentId: 2, branchId: 5 })).s === 400);
ok("head invites branch staff", (await head.post("/api/invites", { email: stEmail, departmentId: 2, branchId: 3 })).s === 200);
const it = linkFor(stEmail, "invite"); ok("invitation mail written", !!it);
ok("invite preview", (await tw.f(`/api/invites/accept?token=${it}`)).j?.branch?.includes("Township"));
ok("accept invite", (await tw.post("/api/invites/accept", { token: it, name: "Township Officer", password: "staffpass123" })).s === 200);
ok("invite cannot be reused", (await tw.post("/api/invites/accept", { token: it, name: "X Y", password: "staffpass123" })).s === 400);
const me = (await tw.f("/api/me")).j.user; ok("new staff is department, verified, in branch 3", me.role === "department" && me.verified && me.branchId === 3 && !me.isHead);
ok("new Township staff sees the Township complaint", (await tw.f("/api/desk")).j.items.some((c) => c.id === id));
ok("head sees team", (await head.f("/api/invites")).j.staff.some((s) => s.email === stEmail));
ok("head removes staff", (await head.f(`/api/team?user=${me.id}`, { method: "DELETE" })).s === 200);
ok("removed staff session is dead", (await tw.f("/api/me")).j.user === null);
const adm = new S(); await adm.post("/api/auth/login", { email: "admin@fixly.test", password: PW }); await adm.post("/api/auth/login", { email: "admin@fixly.test", password: PW, code: totp("JBSWY3DPEHPK3PXP") });
ok("admin invites a head", (await adm.post("/api/invites", { email: `h${Date.now()}@test.local`, departmentId: 3, head: true })).s === 200);
ok("admin adds a branch", (await adm.post("/api/team", { departmentId: 2, name: "WASA Test Branch", lat: 31.6, lng: 74.4 })).s === 200);
ok("citizen cannot add a branch", (await u.post("/api/team", { departmentId: 2, name: "Nope Nope", lat: 31.6, lng: 74.4 })).s === 403);
// password reset
ok("forgot gives same answer for unknown email", (await new S().post("/api/auth/forgot", { email: "nobody@test.local" })).j.ok === true);
await new S().post("/api/auth/forgot", { email }); const rt = linkFor(email, "reset"); ok("reset mail written", !!rt);
ok("weak new password refused", (await new S().post("/api/auth/reset", { token: rt, password: "short" })).s === 400);
ok("reset works", (await new S().post("/api/auth/reset", { token: rt, password: "secondpass123" })).s === 200);
ok("reset token cannot be reused", (await new S().post("/api/auth/reset", { token: rt, password: "thirdpass123" })).s === 400);
ok("old session logged out by reset", (await u.f("/api/me")).j.user === null);
ok("old password refused", (await new S().post("/api/auth/login", { email, password: "firstpass123" })).s === 401);
const u2 = new S(); ok("new password works", (await u2.post("/api/auth/login", { email, password: "secondpass123" })).s === 200);
// account deletion
ok("delete needs the right password", (await u2.post("/api/me", { password: "wrong-wrong" }, "DELETE")).s === 401);
ok("last admin cannot delete themselves", (await adm.post("/api/me", { password: PW }, "DELETE")).s === 400);
ok("delete works", (await u2.post("/api/me", { password: "secondpass123" }, "DELETE")).s === 200);
ok("deleted user cannot log in", (await new S().post("/api/auth/login", { email, password: "secondpass123" })).s === 401);
const pub = await new S().f(`/api/complaints/${id}`); ok("complaint stays after deletion", pub.s === 200);
const adminView = (await adm.f(`/api/complaints/${id}`)).j; ok("admin sees reporter as Deleted user, no email", adminView.reporter?.name === "Deleted user" && !/new\d+@test/.test(JSON.stringify(adminView)));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
