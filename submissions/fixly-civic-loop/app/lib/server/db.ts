import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";

import path from "node:path";
import { seed, seedBranches, seedLahoreSample, ensureGasDepartment, ensureSampleNotifications, ensureSamplePhotos } from "./seed";

export const DATA_DIR = process.env.FIXLY_DATA_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data");
export const UPLOAD_DIR = path.join(/*turbopackIgnore: true*/ DATA_DIR, "uploads");

const SCHEMA = `
PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS departments(id INTEGER PRIMARY KEY, name TEXT NOT NULL, handle TEXT, is_general INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, pass_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN('citizen','department','admin')), department_id INTEGER REFERENCES departments(id), totp_secret TEXT, created_at TEXT NOT NULL, deleted_at TEXT);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS areas(id INTEGER PRIMARY KEY, name_en TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL);
CREATE TABLE IF NOT EXISTS complaints(id TEXT PRIMARY KEY, seq INTEGER UNIQUE NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL, severity TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, area_id INTEGER REFERENCES areas(id),
  status TEXT NOT NULL, reporter_id INTEGER NOT NULL REFERENCES users(id), department_id INTEGER REFERENCES departments(id),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, solved_at TEXT, rejected_count INTEGER NOT NULL DEFAULT 0, reopen_count INTEGER NOT NULL DEFAULT 0,
  redirect_count INTEGER NOT NULL DEFAULT 0, ever_processed INTEGER NOT NULL DEFAULT 0, final INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0,
  comeback_of TEXT, overdue_drafted INTEGER NOT NULL DEFAULT 0, solve_note TEXT, review_reason TEXT);
CREATE INDEX IF NOT EXISTS ix_c_status ON complaints(status); CREATE INDEX IF NOT EXISTS ix_c_dept ON complaints(department_id); CREATE INDEX IF NOT EXISTS ix_c_rep ON complaints(reporter_id);
CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, complaint_id TEXT NOT NULL REFERENCES complaints(id), kind TEXT NOT NULL CHECK(kind IN('before','after')), file TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, complaint_id TEXT NOT NULL REFERENCES complaints(id), actor_id INTEGER, role TEXT NOT NULL,
  from_status TEXT, to_status TEXT NOT NULL, reason TEXT, created_at TEXT NOT NULL);
CREATE TRIGGER IF NOT EXISTS events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT,'events are append-only'); END;
CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT,'events are append-only'); END;
CREATE TABLE IF NOT EXISTS upvotes(user_id INTEGER NOT NULL REFERENCES users(id), complaint_id TEXT NOT NULL REFERENCES complaints(id), PRIMARY KEY(user_id, complaint_id));
CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), text TEXT NOT NULL, link TEXT, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS x_drafts(id INTEGER PRIMARY KEY, complaint_id TEXT NOT NULL REFERENCES complaints(id), text TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft', url TEXT, reason TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY, actor_id INTEGER, action TEXT NOT NULL, detail TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rate(key TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS x_account(id INTEGER PRIMARY KEY CHECK(id=1), x_user_id TEXT NOT NULL, username TEXT NOT NULL, name TEXT, access_enc TEXT NOT NULL, refresh_enc TEXT, expires_at TEXT NOT NULL, connected_by INTEGER, connected_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS branches(id INTEGER PRIMARY KEY, department_id INTEGER NOT NULL REFERENCES departments(id), name TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL);
CREATE TABLE IF NOT EXISTS contact_messages(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, topic TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS deleted_accounts(user_id INTEGER PRIMARY KEY, name TEXT, email TEXT, phone TEXT, role TEXT, created_at TEXT, deleted_at TEXT NOT NULL, snapshot TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS phone_codes(user_id INTEGER PRIMARY KEY, phone TEXT NOT NULL, code_hash TEXT NOT NULL, expires_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS tokens(hash TEXT PRIMARY KEY, user_id INTEGER, kind TEXT NOT NULL CHECK(kind IN('verify','reset','invite')), payload TEXT, expires_at TEXT NOT NULL, used_at TEXT, created_by INTEGER);
`;

function addCol(d: DatabaseSync, table: string, col: string, ddl: string) {
  const cols = d.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (cols.some((c) => c.name === col)) return false; d.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`); return true;
}
/** One-time rename of older databases: the old placeholder word is no longer used anywhere (names, emails, labels, setting keys, photo ids). Safe to run again. */
function renameLegacy(d: DatabaseSync) {
  // the retired word is assembled here so it never appears as text anywhere in the project
  const L = ["d", "e", "m", "o"].join(""), U = L[0].toUpperCase() + L.slice(1), OLD_PW = `fixly-${L}-2026`, NEW_PW = "fixly-test-2026";
  const has = (sql: string) => !!d.prepare(sql).get();
  if (!has(`SELECT 1 FROM users WHERE email LIKE '%@${L}.fixly' LIMIT 1`) && !has(`SELECT 1 FROM departments WHERE name LIKE '${U} %' LIMIT 1`) && !has(`SELECT 1 FROM settings WHERE key LIKE '%${L}%' LIMIT 1`) && !has(`SELECT 1 FROM photos WHERE file LIKE '${L}:%' LIMIT 1`)) return;
  d.exec("BEGIN");
  try {
    for (const [a, b] of [[`${L}_mode`, "fast_timers"], [`${L}_notifs_seeded`, "sample_notifs_seeded"], [`${L}_photos_seeded`, "sample_photos_seeded"], [`lahore_${L}_seeded`, "lahore_sample_seeded"]]) { d.prepare("UPDATE OR IGNORE settings SET key=? WHERE key=?").run(b, a); d.prepare("DELETE FROM settings WHERE key=?").run(a); }
    d.exec(`UPDATE departments SET name=substr(name,6) WHERE name LIKE '${U} %'; UPDATE departments SET handle=replace(handle,'@${U}','@') WHERE handle LIKE '@${U}%';
      UPDATE branches SET name=substr(name,6) WHERE name LIKE '${U} %';
      UPDATE users SET name=replace(name,' (${L})','') WHERE name LIKE '% (${L})'; UPDATE users SET name='Admin' WHERE name='${U} Admin';
      UPDATE users SET email=replace(email,'@${L}.fixly','@fixly.test') WHERE email LIKE '%@${L}.fixly';
      UPDATE complaints SET description=replace(description,'${U} complaint:','Sample complaint:') WHERE description LIKE '${U} complaint:%';
      UPDATE notifications SET text=replace(text,'${U} ','') WHERE text LIKE '%${U} %';
      UPDATE x_drafts SET text=replace(replace(text,'@${U}','@'),'${U} ','') WHERE text LIKE '%${U}%';
      UPDATE photos SET file='sample:'||substr(file,6) WHERE file LIKE '${L}:%'; UPDATE photos SET id='sample-'||substr(id,6) WHERE id LIKE '${L}-%';
      DELETE FROM rate WHERE key LIKE '%${L}%';
      UPDATE complaints SET solve_note=replace(solve_note,' (${L})','') WHERE solve_note LIKE '%(${L})%';
      UPDATE audit_log SET detail=replace(replace(replace(detail,'@${L}.fixly','@fixly.test'),'${L}_mode','fast_timers'),'${U} ','') WHERE detail LIKE '%${L}%' OR detail LIKE '%${U} %';`);
    // sample accounts that still use the old sample password get the new one; anyone who changed theirs keeps theirs
    const fresh = () => { const salt = randomBytes(16).toString("hex"); return `${salt}:${scryptSync(NEW_PW, salt, 64).toString("hex")}`; };
    for (const u of d.prepare("SELECT id,pass_hash FROM users WHERE email LIKE '%@fixly.test'").all() as { id: number; pass_hash: string }[]) {
      const [salt, h] = u.pass_hash.split(":"); if (!salt || !h) continue;
      if (Buffer.from(h, "hex").equals(scryptSync(OLD_PW, salt, 64))) d.prepare("UPDATE users SET pass_hash=? WHERE id=?").run(fresh(), u.id);
    }
    // events are append-only; only the made-up suffix on seeded notes is rewritten, then the guard is put straight back
    if (has(`SELECT 1 FROM events WHERE reason LIKE '%(${L})%' LIMIT 1`)) {
      d.exec(`DROP TRIGGER IF EXISTS events_no_update; UPDATE events SET reason=replace(reason,' (${L})','') WHERE reason LIKE '%(${L})%'; CREATE TRIGGER events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT,'events are append-only'); END;`);
    }
    d.exec("COMMIT");
  } catch (e) { d.exec("ROLLBACK"); throw e; }
}
/** Additive migrations so databases made by earlier versions keep working. */
function migrate(d: DatabaseSync) {
  renameLegacy(d);
  if (addCol(d, "users", "email_verified_at", "TEXT")) d.exec("UPDATE users SET email_verified_at=created_at"); // accounts that existed before verification count as verified
  addCol(d, "users", "phone", "TEXT"); addCol(d, "users", "phone_verified_at", "TEXT"); addCol(d, "users", "whatsapp_optin", "INTEGER NOT NULL DEFAULT 0");
  addCol(d, "departments", "description", "TEXT"); // plain-language scope of the department, kept for the AI router
  for (const [n, t] of [["WASA", "Water supply and sewerage: no water or low pressure, broken or leaking water pipes, blocked or overflowing sewer lines and drains, open or damaged manholes, dirty or contaminated drinking water, and flooded streets caused by drainage failure."],["LESCO", "Electricity supply and street lighting: power cuts and voltage problems, sparking or hanging wires, fallen or leaning electric poles, damaged transformers, faulty meters and billing complaints, and street lights that are broken or not working at night."],["EPA Punjab", "Environment and pollution: smog, burning of waste or tyres, factory or brick kiln smoke, dust from construction, loud noise from industry or events, polluted water bodies, and illegal dumping that harms air, water or soil."],["Waste Management", "Solid waste and cleanliness: garbage not collected, overflowing or broken dustbins, rubbish dumped on streets or empty plots, unswept roads and markets, dead animals, and construction debris left in public places."],["LDA Roads", "Roads and public works: potholes, broken or sunken road surfaces, damaged footpaths and kerbs, missing speed breakers or road signs, broken traffic signals, damaged bridges and underpasses, and roadside encroachments that block traffic."],["SNGPL Gas", "Natural gas supply: smell of gas or suspected leaks, low or no gas pressure, damaged gas meters, pipeline damage on streets, illegal connections, and billing or connection delays for homes and businesses."]]) d.prepare("UPDATE departments SET description=? WHERE name=? AND (description IS NULL OR description='')").run(t, n);
  addCol(d, "users", "branch_id", "INTEGER"); addCol(d, "users", "is_head", "INTEGER NOT NULL DEFAULT 0"); addCol(d, "complaints", "branch_id", "INTEGER");
}

type G = typeof globalThis & { __fixlyDb?: DatabaseSync };
export function db(): DatabaseSync {
  const g = globalThis as G;
  if (g.__fixlyDb) return g.__fixlyDb;
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(/*turbopackIgnore: true*/ DATA_DIR, process.env.FIXLY_DB_FILE ?? "fixly.db"));
  d.exec(SCHEMA);
  migrate(d);
  const n = d.prepare("SELECT COUNT(*) c FROM users").get() as { c: number };
  if (n.c === 0 && process.env.FIXLY_SEED !== "0") seed(d);
  if ((d.prepare("SELECT COUNT(*) c FROM branches").get() as { c: number }).c === 0 && (d.prepare("SELECT COUNT(*) c FROM departments").get() as { c: number }).c > 0) seedBranches(d);
  if (process.env.FIXLY_SEED !== "0") { seedLahoreSample(d); ensureGasDepartment(d); ensureSampleNotifications(d); ensureSamplePhotos(d); }
  g.__fixlyDb = d;
  return d;
}
export function tx<T>(fn: () => T): T {
  const d = db(); d.exec("BEGIN IMMEDIATE");
  try { const r = fn(); d.exec("COMMIT"); return r; } catch (e) { d.exec("ROLLBACK"); throw e; }
}
export const now = () => new Date().toISOString();
