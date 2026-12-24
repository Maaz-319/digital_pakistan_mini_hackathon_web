// Profile changes, security checks and WhatsApp. Needs the data dir the server uses:
//   FIXLY_DATA_DIR=/tmp/x node scripts/smoke3.mjs http://localhost:3114
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
const B = process.argv[2] ?? "http://localhost:3000"; const DIR = process.env.FIXLY_DATA_DIR ?? "./data"; const PW = "fixly-test-2026";
let pass = 0, fail = 0; const ok = (n, c, x = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"}  ${n}${c ? "" : "  " + x}`); };
class S { c = ""; async f(p, o = {}) { const r = await fetch(B + p, { ...o, headers: { ...(o.headers ?? {}), cookie: this.c, origin: B }, redirect: "manual" }); const sc = r.headers.getSetCookie?.() ?? []; if (sc.length) this.c = sc.map((x) => x.split(";")[0]).join("; "); const t = await r.text(); let j; try { j = JSON.parse(t); } catch {} return { s: r.status, j, t }; }
  post(p, b, m = "POST") { return this.f(p, { method: m, headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); } login(e, p = PW) { return this.post("/api/auth/login", { email: e, password: p }); } }
const outbox = () => readdirSync(path.join(DIR, "outbox")).sort();
const read = (f) => readFileSync(path.join(DIR, "outbox", f), "utf8");
const wa = () => outbox().filter((f) => f.includes("-whatsapp-")).map(read);
const mailLink = (to) => read(outbox().filter((f) => !f.includes("-whatsapp-")).reverse().find((f) => read(f).startsWith(`To: ${to}\n`) && read(f).includes("/verify?token=")))?.match(/token=([a-f0-9]+)/)?.[1];

const u = new S(); const email = `prof${Date.now()}@test.local`; const email2 = `new${Date.now()}@test.local`;
await u.post("/api/auth/signup", { name: "Pro File", email, password: "firstpass123" });
ok("profile needs login", (await new S().f("/api/me/profile")).s === 401);
let p = (await u.f("/api/me/profile")).j; ok("profile shows no phone yet", p.name === "Pro File" && p.phone === null && p.whatsapp === false);

// name
ok("name change with wrong password refused", (await u.post("/api/me/profile", { name: "Hacker", password: "nope" }, "PATCH")).s === 401);
ok("name change with right password works", (await u.post("/api/me/profile", { name: "Pro Renamed", password: "firstpass123" }, "PATCH")).s === 200 && (await u.f("/api/me/profile")).j.name === "Pro Renamed");

// password
const other = new S(); await other.login(email, "firstpass123"); ok("second device logged in", (await other.f("/api/me")).j.user?.email === email);
ok("password change with wrong current refused", (await u.post("/api/me/password", { current: "nope", next: "secondpass123" })).s === 401);
ok("too short new password refused", (await u.post("/api/me/password", { current: "firstpass123", next: "short" })).s === 400);
ok("same password refused", (await u.post("/api/me/password", { current: "firstpass123", next: "firstpass123" })).s === 400);
ok("password change works", (await u.post("/api/me/password", { current: "firstpass123", next: "secondpass123" })).s === 200);
ok("this device stays logged in", (await u.f("/api/me")).j.user?.email === email);
ok("other device is logged out", (await other.f("/api/me")).j.user === null);
ok("old password no longer works", (await new S().login(email, "firstpass123")).s !== 200);
ok("new password works", (await new S().login(email, "secondpass123")).s === 200);

// email
ok("email change with wrong password refused", (await u.post("/api/me/email", { email: email2, password: "nope" })).s === 401);
ok("email already taken refused", (await u.post("/api/me/email", { email: "ayesha@fixly.test", password: "secondpass123" })).s === 400);
ok("email change request accepted", (await u.post("/api/me/email", { email: email2, password: "secondpass123" })).s === 200);
ok("email unchanged until the link is opened", (await u.f("/api/me/profile")).j.email === email);
const et = mailLink(email2); ok("link went to the NEW address", !!et);
ok("opening the link changes the email", (await new S().post("/api/auth/verify", { token: et })).s === 200 && (await u.f("/api/me/profile")).j.email === email2);
ok("link cannot be used twice", (await new S().post("/api/auth/verify", { token: et })).s === 400);
ok("login with the new email works", (await new S().login(email2, "secondpass123")).s === 200);

// phone + whatsapp
const num = "0300" + String(Date.now()).slice(-7);
ok("phone: wrong password refused", (await u.post("/api/me/phone", { phone: num, password: "nope" })).s === 401);
ok("phone: bad Pakistani prefix refused", (await u.post("/api/me/phone", { phone: "0350 1234567", password: "secondpass123" })).s === 400);
ok("phone: too short refused", (await u.post("/api/me/phone", { phone: "0300 12345", password: "secondpass123" })).s === 400);
ok("phone: invalid number refused", (await u.post("/api/me/phone", { phone: "12ab", password: "secondpass123" })).s === 400);
const st = await u.post("/api/me/phone", { phone: num, password: "secondpass123" }); ok("phone: code sent", st.s === 200 && st.j.phone === "+92" + num.slice(1), st.t);
ok("phone is not saved before the code", (await u.f("/api/me/profile")).j.phone === null);
const code = wa().reverse().find((m) => m.includes(st.j.phone))?.match(/code is (\d{6})/)?.[1]; ok("code was written to the WhatsApp outbox", !!code);
ok("wrong code refused", (await u.post("/api/me/phone", { code: code === "000000" ? "111111" : "000000" }, "PUT")).s === 400);
ok("right code saves the number", (await u.post("/api/me/phone", { code }, "PUT")).s === 200);
p = (await u.f("/api/me/profile")).j; ok("profile shows the number and updates on", p.phone === st.j.phone && p.whatsapp === true && /•/.test(p.phoneMasked));
const dup = new S(); await dup.post("/api/auth/signup", { name: "Dup", email: `dup${Date.now()}@test.local`, password: "firstpass123" });
ok("same number on another account refused", (await dup.post("/api/me/phone", { phone: num, password: "firstpass123" })).s === 400);
ok("turning updates off works", (await u.post("/api/me/phone", { whatsapp: false }, "PATCH")).s === 200 && (await u.f("/api/me/profile")).j.whatsapp === false);

// real notification reaches WhatsApp only when on: use the sample citizen
const a = new S(); await a.login("ayesha@fixly.test"); const an = "0311" + String(Date.now()).slice(-7);
const as = await a.post("/api/me/phone", { phone: an, password: PW }); const ac = wa().reverse().find((m) => m.includes(as.j.phone))?.match(/code is (\d{6})/)?.[1];
await a.post("/api/me/phone", { code: ac }, "PUT");
const f = new FormData(); Object.entries({ title: "Test drain for WhatsApp check", description: "x", category: "Water & sewerage", severity: "Low", lat: "31.5111", lng: "74.3111", confirmNotDuplicate: "1" }).forEach(([k, v]) => f.append(k, v));
const mk = await a.f("/api/complaints", { method: "POST", body: f }); ok("citizen filed a complaint", mk.s === 201, mk.t);
const d = new S(); await d.login("wasa.head@fixly.test"); const before = wa().length;
ok("department starts processing", (await d.post(`/api/complaints/${mk.j.id}/transition`, { to: "processing" })).s === 200);
await new Promise((r) => setTimeout(r, 500)); const after = wa();
ok("update reached the citizen's WhatsApp", after.length === before + 1 && after.at(-1).includes(as.j.phone) && after.at(-1).includes("Fixly:"), after.at(-1));
await a.post("/api/me/phone", { whatsapp: false }, "PATCH"); const b2 = wa().length;
await d.post(`/api/complaints/${mk.j.id}/transition`, { to: "rejected", reason: "Testing the off switch" }); await new Promise((r) => setTimeout(r, 500));
ok("nothing is sent when updates are off", wa().length === b2);

// remove
ok("remove needs the password", (await u.post("/api/me/phone", { password: "nope" }, "DELETE")).s === 401);
ok("remove works", (await u.post("/api/me/phone", { password: "secondpass123" }, "DELETE")).s === 200 && (await u.f("/api/me/profile")).j.phone === null);
ok("cannot switch updates on without a number", (await u.post("/api/me/phone", { whatsapp: true }, "PATCH")).s === 400);
// signup with a WhatsApp number + deleted account kept in archive
ok("signup with a bad number refused", (await new S().post("/api/auth/signup", { name: "Bad Phone", email: `bp${Date.now()}@test.local`, password: "firstpass123", phone: "12ab" })).s === 400);
const sg = new S(); const sn = "0322" + String(Date.now()).slice(-7); const sem = `sg${Date.now()}@test.local`;
const sr = await sg.post("/api/auth/signup", { name: "Signup Phone", email: sem, password: "firstpass123", phone: sn }); ok("signup with number sends a code", sr.s === 200 && sr.j.phone === "+92" + sn.slice(1), sr.t);
const sc = wa().reverse().find((m) => m.includes(sr.j.phone))?.match(/code is (\d{6})/)?.[1];
ok("number not saved before the code", (await sg.f("/api/me/profile")).j.phone === null);
ok("code from signup confirms the number", (await sg.post("/api/me/phone", { code: sc }, "PUT")).s === 200 && (await sg.f("/api/me/profile")).j.whatsapp === true);
const { DatabaseSync } = await import("node:sqlite"); const dbf = new DatabaseSync(path.join(DIR, "fixly.db"));
const uid = dbf.prepare("SELECT id FROM users WHERE email=?").get(sem).id;
ok("delete account", (await sg.post("/api/me", { password: "firstpass123" }, "DELETE")).s === 200);
const ar = dbf.prepare("SELECT name,email,phone FROM deleted_accounts WHERE user_id=?").get(uid);
ok("deleted user's data is kept in the archive", ar?.name === "Signup Phone" && ar.email === sem && ar.phone === sr.j.phone, JSON.stringify(ar));
ok("deleted user cannot log in", (await new S().login(sem, "firstpass123")).s !== 200);
ok("public row no longer shows the name", dbf.prepare("SELECT name FROM users WHERE id=?").get(uid).name === "Deleted user");
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
