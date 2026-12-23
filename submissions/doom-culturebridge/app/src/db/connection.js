const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { DB_PATH } = require('../config');

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

let dbInstance = null;

function openDatabase(dbPath = DB_PATH) {
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  return db;
}

const DOMAIN_BY_SHORT_CODE = {
  PU: 'pu.edu.pk',
  UET: 'uet.edu.pk',
  NED: 'ned.edu.pk',
  UOK: 'uok.edu.pk',
  UOP: 'uop.edu.pk',
  UOB: 'uob.edu.pk',
};

function initSchema(db) {
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);

  // Safe non-destructive migration for existing databases created before signup/profile update
  const uniCols = db.prepare('PRAGMA table_info(universities)').all().map((c) => c.name);
  if (!uniCols.includes('email_domain')) {
    db.exec("ALTER TABLE universities ADD COLUMN email_domain TEXT NOT NULL DEFAULT ''");
  }

  const updateDomain = db.prepare(
    "UPDATE universities SET email_domain = ? WHERE short_code = ? AND (email_domain IS NULL OR email_domain = '')"
  );
  for (const [code, domain] of Object.entries(DOMAIN_BY_SHORT_CODE)) {
    updateDomain.run(domain, code);
  }

  // Add link-list fields to existing city guides without touching applications.
  const guideCols = db.prepare('PRAGMA table_info(city_guides)').all().map((c) => c.name);
  for (const col of ['historical_places_en', 'historical_places_ur', 'famous_food_spots_en', 'famous_food_spots_ur']) {
    if (!guideCols.includes(col)) {
      db.exec(`ALTER TABLE city_guides ADD COLUMN ${col} TEXT NOT NULL DEFAULT '[]'`);
    }
  }

  // Safe non-destructive migration for CGPA columns
  const apCols = db.prepare('PRAGMA table_info(application_profiles)').all().map((c) => c.name);
  if (!apCols.includes('student_roll_number')) {
    db.exec('ALTER TABLE application_profiles ADD COLUMN student_roll_number TEXT');
  }
  if (!apCols.includes('cgpa')) {
    db.exec('ALTER TABLE application_profiles ADD COLUMN cgpa REAL CHECK (cgpa IS NULL OR (cgpa >= 0 AND cgpa <= 4))');
  }
  if (!apCols.includes('culture_share')) {
    db.exec('ALTER TABLE application_profiles ADD COLUMN culture_share TEXT');
  }
  if (!apCols.includes('cocurricular_submitted_at')) {
    db.exec('ALTER TABLE application_profiles ADD COLUMN cocurricular_submitted_at TEXT');
  }

  const progCols = db.prepare('PRAGMA table_info(programs)').all().map((c) => c.name);
  if (!progCols.includes('min_cgpa')) {
    db.exec('ALTER TABLE programs ADD COLUMN min_cgpa REAL CHECK (min_cgpa IS NULL OR (min_cgpa >= 0 AND min_cgpa <= 4))');
  }

  // Keep NOC workflow separate from application status and backfill existing approvals.
  db.prepare(
    "INSERT OR IGNORE INTO application_nocs (application_id, status) SELECT id, 'pending' FROM applications WHERE status = 'approved_by_home'"
  ).run();
}

function getDb() {
  if (!dbInstance) {
    dbInstance = openDatabase();
    initSchema(dbInstance);
  }
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  openDatabase,
  initSchema,
  getDb,
  closeDb,
};
