'use strict';

/**
 * Migration runner for HisaabHub.
 *
 * Usage:
 *   npm run db:migrate     apply all pending migrations
 *   npm run db:status      list applied and pending migrations
 *
 * Each migration runs inside a transaction and is recorded with a checksum.
 * An advisory lock prevents two processes from migrating at the same time.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Client } = require('pg');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const LOCK_KEY = 'hisaabhub:migrations';

function connectionConfig() {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL };
  }
  return {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'hisaabhub',
    user: process.env.PGUSER || 'hisaabhub',
    password: process.env.PGPASSWORD || '',
  };
}

function readMigrations() {
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((name) => /^\d{4}_.+\.sql$/.test(name))
    .sort()
    .map((name) => {
      const filePath = path.join(MIGRATIONS_DIR, name);
      const sql = fs.readFileSync(filePath, 'utf8');
      return {
        name,
        sql,
        checksum: crypto.createHash('sha256').update(sql).digest('hex'),
      };
    });
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT PRIMARY KEY,
      checksum   TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function status(client) {
  await ensureMigrationsTable(client);
  const { rows } = await client.query('SELECT name, checksum, applied_at FROM schema_migrations ORDER BY name');
  const applied = new Map(rows.map((row) => [row.name, row]));
  const migrations = readMigrations();

  let pending = 0;
  for (const migration of migrations) {
    const record = applied.get(migration.name);
    if (!record) {
      pending += 1;
      console.log(`PENDING  ${migration.name}`);
    } else if (record.checksum !== migration.checksum) {
      console.log(`CHANGED  ${migration.name}  (already applied with a different checksum)`);
    } else {
      console.log(`APPLIED  ${migration.name}  ${record.applied_at.toISOString()}`);
    }
  }

  const unknown = [...applied.keys()].filter(
    (name) => !migrations.some((migration) => migration.name === name)
  );
  for (const name of unknown) {
    console.log(`MISSING  ${name}  (recorded in database but not on disk)`);
  }
  console.log(`\n${migrations.length - pending}/${migrations.length} migrations applied.`);
}

async function migrate(client) {
  await client.query('SELECT pg_advisory_lock(hashtext($1))', [LOCK_KEY]);
  try {
    await ensureMigrationsTable(client);
    const { rows } = await client.query('SELECT name, checksum FROM schema_migrations');
    const applied = new Map(rows.map((row) => [row.name, row.checksum]));
    const migrations = readMigrations();
    let count = 0;

    for (const migration of migrations) {
      const existing = applied.get(migration.name);
      if (existing) {
        if (existing !== migration.checksum) {
          throw new Error(
            `Migration ${migration.name} was already applied with a different checksum. ` +
              'Create a new migration instead of editing an applied one.'
          );
        }
        continue;
      }

      console.log(`Applying ${migration.name} ...`);
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query(
          'INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)',
          [migration.name, migration.checksum]
        );
        await client.query('COMMIT');
        count += 1;
        console.log(`  applied ${migration.name}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${migration.name} failed: ${error.message}`);
      }
    }

    console.log(count === 0 ? 'Database is up to date.' : `Applied ${count} migration(s).`);
  } finally {
    await client.query('SELECT pg_advisory_unlock(hashtext($1))', [LOCK_KEY]);
  }
}

async function main() {
  const wantsStatus = process.argv.includes('--status');
  const client = new Client(connectionConfig());
  try {
    await client.connect();
  } catch (error) {
    console.error('Could not connect to PostgreSQL.');
    console.error(`  ${error.message}`);
    console.error('Check DATABASE_URL (or PG* variables) in your .env file and that PostgreSQL is running.');
    process.exitCode = 1;
    return;
  }

  try {
    if (wantsStatus) {
      await status(client);
    } else {
      await migrate(client);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();
