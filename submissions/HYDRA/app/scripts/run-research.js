'use strict';

/**
 * Runs one research cycle in the foreground, using the exact same runner as
 * the background scheduler:
 *
 *   npm run research:run -- --type opportunities
 *
 * The advisory lock prevents overlap with a running worker.
 */

const fs = require('node:fs');
const path = require('node:path');
const { pool } = require('../server/db/pool');
const runner = require('../server/research/runner');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

function arg(flag, fallback) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : fallback;
}

async function main() {
  const jobType = arg('--type', 'full');
  if (!['full', 'mandi', 'opportunities'].includes(jobType)) {
    throw new Error('--type must be full, mandi or opportunities.');
  }

  await runner.recoverStaleJobs();
  const client = await pool.connect();
  let locked = false;
  try {
    const lock = await client.query('SELECT pg_try_advisory_lock(hashtext($1)) AS locked', [
      runner.ADVISORY_LOCK_KEY,
    ]);
    locked = lock.rows[0].locked;
    if (!locked) {
      throw new Error('Another research process is already running. Try again later.');
    }

    const created = await client.query(
      `INSERT INTO research_jobs (job_type, trigger, status, scheduled_for)
       VALUES ($1, 'cli', 'pending', now()) RETURNING id`,
      [jobType]
    );
    console.log(`Queued research job #${created.rows[0].id} (${jobType}).`);

    const job = await runner.claimNextJob(client);
    if (!job) throw new Error('Job could not be claimed.');
    const result = await runner.executeJob(job, client);
    console.log(`Job #${job.id} finished with status: ${result.status}`);
  } finally {
    if (locked) {
      await client.query('SELECT pg_advisory_unlock(hashtext($1))', [runner.ADVISORY_LOCK_KEY]).catch(() => {});
    }
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
