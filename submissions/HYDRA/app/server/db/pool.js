'use strict';

const { Pool, types } = require('pg');
const config = require('../config');

// DATE columns (OID 1082) must stay calendar dates. The default parser turns
// them into local-midnight Date objects, which JSON-serializes to the previous
// day in UTC. Returning the raw YYYY-MM-DD string avoids off-by-one days.
types.setTypeParser(1082, (value) => value);

const poolOptions = config.databaseUrl
  ? { connectionString: config.databaseUrl }
  : {
      host: config.pg.host,
      port: config.pg.port,
      database: config.pg.database,
      user: config.pg.user,
      password: config.pg.password,
    };

if (config.pgssl) {
  poolOptions.ssl = { rejectUnauthorized: false };
}

const pool = new Pool({
  ...poolOptions,
  max: config.pgPoolMax,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  application_name: 'hisaabhub',
});

pool.on('error', (error) => {
  // Idle clients can fail (e.g. database restart); never crash the process.
  // eslint-disable-next-line no-console
  console.error(`[db] idle client error: ${error.message}`);
});

function query(text, params) {
  return pool.query(text, params);
}

async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback failures; the original error is more useful.
    }
    throw error;
  } finally {
    client.release();
  }
}

async function checkDatabase() {
  try {
    const started = Date.now();
    const { rows } = await pool.query(
      "SELECT current_database() AS database, current_user AS db_user, version() AS version, now() AS server_time"
    );
    return {
      connected: true,
      latencyMs: Date.now() - started,
      database: rows[0].database,
      user: rows[0].db_user,
      version: String(rows[0].version).split(' ').slice(0, 2).join(' '),
      serverTime: rows[0].server_time,
    };
  } catch (error) {
    return { connected: false, error: error.message };
  }
}

async function getSchemaStatus() {
  try {
    const { rows } = await pool.query(`
      SELECT
        to_regclass('public.schema_migrations') IS NOT NULL AS has_migrations,
        to_regclass('public.users') IS NOT NULL AS has_users,
        to_regclass('public.mandi_prices') IS NOT NULL AS has_mandi,
        to_regclass('public.investment_opportunities') IS NOT NULL AS has_opportunities
    `);
    const row = rows[0];
    let applied = 0;
    if (row.has_migrations) {
      const result = await pool.query('SELECT count(*)::int AS count FROM schema_migrations');
      applied = result.rows[0].count;
    }
    return {
      migrated: Boolean(row.has_users && row.has_mandi && row.has_opportunities),
      appliedMigrations: applied,
    };
  } catch (error) {
    return { migrated: false, appliedMigrations: 0, error: error.message };
  }
}

async function closePool() {
  await pool.end();
}

module.exports = { pool, query, withTransaction, checkDatabase, getSchemaStatus, closePool };
