import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { config } from './config.ts';

export const db = new DatabaseSync(config.dbFile);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 4000;

CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, label TEXT NOT NULL, label_ur TEXT NOT NULL DEFAULT '',
  department_id INTEGER NOT NULL REFERENCES departments(id), active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS areas (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, name_ur TEXT NOT NULL DEFAULT '',
  lat REAL NOT NULL, lng REAL NOT NULL, radius_m INTEGER NOT NULL,
  population INTEGER, population_source TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('CITIZEN','OFFICER','ADMIN')),
  department_id INTEGER REFERENCES departments(id), area_id INTEGER REFERENCES areas(id),
  active INTEGER NOT NULL DEFAULT 1, is_demo INTEGER NOT NULL DEFAULT 0, token_version INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL, last_active_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS workers (
  id INTEGER PRIMARY KEY, department_id INTEGER NOT NULL REFERENCES departments(id), name TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, description TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id), department_id INTEGER NOT NULL REFERENCES departments(id),
  reporter_id INTEGER NOT NULL REFERENCES users(id), area_id INTEGER REFERENCES areas(id),
  lat REAL NOT NULL, lng REAL NOT NULL, accuracy_m REAL,
  location_source TEXT NOT NULL CHECK (location_source IN ('GPS','MANUAL','DEMO')),
  address TEXT NOT NULL DEFAULT '', severity INTEGER NOT NULL CHECK (severity BETWEEN 1 AND 4),
  impact INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 4), hazard TEXT, status TEXT NOT NULL,
  confirmations INTEGER NOT NULL DEFAULT 0, community_verified_at INTEGER, actionable_at INTEGER, due_at INTEGER,
  officer_id INTEGER REFERENCES users(id), worker_id INTEGER REFERENCES workers(id), reject_reason TEXT,
  resolution_round INTEGER NOT NULL DEFAULT 0, resolution_at INTEGER, closed_at INTEGER,
  is_demo INTEGER NOT NULL DEFAULT 0, client_key TEXT UNIQUE, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_c_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_c_dept ON complaints(department_id, status);
CREATE INDEX IF NOT EXISTS idx_c_reporter ON complaints(reporter_id);
CREATE INDEX IF NOT EXISTS idx_c_area ON complaints(area_id);
CREATE TABLE IF NOT EXISTS verifications (
  id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id), user_id INTEGER NOT NULL REFERENCES users(id),
  note TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, UNIQUE (complaint_id, user_id)
);
CREATE TABLE IF NOT EXISTS evidence (
  id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id), user_id INTEGER NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('REPORT','SUPPORT','PROGRESS','RESOLUTION','DISPUTE')), url TEXT NOT NULL,
  round INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_e_complaint ON evidence(complaint_id);
CREATE TABLE IF NOT EXISTS flags (
  id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id), user_id INTEGER NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'OPEN', decided_by INTEGER REFERENCES users(id), decision_note TEXT,
  created_at INTEGER NOT NULL, UNIQUE (complaint_id, user_id)
);
CREATE TABLE IF NOT EXISTS duplicates (
  id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id), other_id INTEGER NOT NULL REFERENCES complaints(id),
  distance_m REAL NOT NULL, status TEXT NOT NULL DEFAULT 'OPEN', decided_by INTEGER REFERENCES users(id), UNIQUE (complaint_id, other_id)
);
CREATE TABLE IF NOT EXISTS resolution_votes (
  id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id), round INTEGER NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id), vote TEXT NOT NULL CHECK (vote IN ('CONFIRM','REJECT')),
  comment TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, UNIQUE (complaint_id, round, user_id)
);
CREATE TABLE IF NOT EXISTS points (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), complaint_id INTEGER NOT NULL REFERENCES complaints(id),
  reason TEXT NOT NULL, points INTEGER NOT NULL, created_at INTEGER NOT NULL, UNIQUE (user_id, complaint_id, reason)
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), complaint_id INTEGER REFERENCES complaints(id),
  type TEXT NOT NULL, body TEXT NOT NULL, read_at INTEGER, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_n_user ON notifications(user_id, created_at);
-- Home areas that are not on the list. One per person; lat and lng are rounded to about 100 metres before they get here.
CREATE TABLE IF NOT EXISTS area_requests (
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id), name TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','ADDED','LINKED','DECLINED')), note TEXT NOT NULL DEFAULT '',
  decided_by INTEGER REFERENCES users(id), created_at INTEGER NOT NULL, decided_at INTEGER
);
CREATE TABLE IF NOT EXISTS geocode_cache (key TEXT PRIMARY KEY, address TEXT NOT NULL, created_at INTEGER NOT NULL);

-- The public ledger. Each entry carries the hash of the entry before it.
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, complaint_id INTEGER NOT NULL REFERENCES complaints(id), actor_id INTEGER REFERENCES users(id),
  actor_role TEXT NOT NULL, type TEXT NOT NULL, from_status TEXT, to_status TEXT, note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ev_complaint ON events(complaint_id, id);
CREATE TABLE IF NOT EXISTS admin_log (
  id INTEGER PRIMARY KEY, actor_id INTEGER REFERENCES users(id), action TEXT NOT NULL, detail TEXT NOT NULL, created_at INTEGER NOT NULL
);
-- Nobody, including this application, can rewrite or erase history.
CREATE TRIGGER IF NOT EXISTS events_no_update BEFORE UPDATE ON events BEGIN SELECT RAISE(ABORT, 'The complaint ledger is append-only'); END;
CREATE TRIGGER IF NOT EXISTS events_no_delete BEFORE DELETE ON events BEGIN SELECT RAISE(ABORT, 'The complaint ledger is append-only'); END;
CREATE TRIGGER IF NOT EXISTS log_no_update BEFORE UPDATE ON admin_log BEGIN SELECT RAISE(ABORT, 'The audit log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS log_no_delete BEFORE DELETE ON admin_log BEGIN SELECT RAISE(ABORT, 'The audit log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS complaints_no_delete BEFORE DELETE ON complaints BEGIN SELECT RAISE(ABORT, 'Complaints cannot be deleted'); END;
`);

// Columns added after the first release. Existing databases get them on the next start and keep their data.
if (!db.prepare('PRAGMA table_info(users)').all().some((c) => c.name === 'tutorial_at')) db.exec('ALTER TABLE users ADD COLUMN tutorial_at INTEGER');

export type Row = Record<string, any>;
type P = SQLInputValue[];
const cache = new Map<string, ReturnType<typeof db.prepare>>();
const prep = (sql: string) => {
  let s = cache.get(sql);
  if (!s) cache.set(sql, (s = db.prepare(sql)));
  return s;
};
export const all = <T = Row>(sql: string, ...p: P) => prep(sql).all(...p) as T[];
export const get = <T = Row>(sql: string, ...p: P) => prep(sql).get(...p) as T | undefined;
export const run = (sql: string, ...p: P) => prep(sql).run(...p);
export const insert = (table: string, row: Record<string, SQLInputValue>): number => {
  const keys = Object.keys(row);
  return Number(run(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`, ...Object.values(row)).lastInsertRowid);
};

let depth = 0;
/** Runs `fn` atomically. Nested calls join the outer transaction. */
export function tx<T>(fn: () => T): T {
  if (depth) return fn();
  db.exec('BEGIN IMMEDIATE');
  depth++;
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  } finally {
    depth--;
  }
}
