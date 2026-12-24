'use strict';

const { pool, query } = require('../db/pool');
const config = require('../config');
const logger = require('../lib/logger');
const runner = require('./runner');

const TICK_MS = 30_000;

let timer = null;
let ticking = false;
const runtime = {
  startedAt: null,
  lastTickAt: null,
  lastJobId: null,
  running: false,
  lastError: null,
};

async function ensureSchedule() {
  const { rows } = await query('SELECT * FROM research_schedule WHERE id = 1');
  if (rows.length === 0) return;
  if (!rows[0].next_run_at) {
    const next = config.research.runOnStart
      ? new Date()
      : new Date(Date.now() + rows[0].interval_hours * 3600_000);
    await query('UPDATE research_schedule SET next_run_at = $1 WHERE id = 1', [next]);
  }
}

async function tick() {
  if (ticking) return;
  ticking = true;
  runtime.lastTickAt = new Date();
  let client;
  let locked = false;
  try {
    client = await pool.connect();
    const lock = await client.query('SELECT pg_try_advisory_lock(hashtext($1)) AS locked', [
      runner.ADVISORY_LOCK_KEY,
    ]);
    locked = lock.rows[0].locked;
    if (!locked) return; // Another process is researching; never overlap.

    const { rows } = await client.query('SELECT * FROM research_schedule WHERE id = 1');
    const schedule = rows[0];
    if (schedule && !schedule.is_paused && schedule.next_run_at && new Date(schedule.next_run_at) <= new Date()) {
      const busy = await client.query(
        "SELECT 1 FROM research_jobs WHERE status IN ('pending','running') LIMIT 1"
      );
      if (busy.rowCount === 0) {
        await client.query(
          "INSERT INTO research_jobs (job_type, trigger, status, scheduled_for) VALUES ('full','schedule','pending',now())"
        );
        logger.info('Scheduled research job queued.');
      }
    }

    const job = await runner.claimNextJob(client);
    if (job) {
      runtime.running = true;
      runtime.lastJobId = job.id;
      await runner.executeJob(job, client);
      runtime.running = false;
    }
  } catch (error) {
    runtime.lastError = error.message;
    runtime.running = false;
    logger.error(`Research scheduler error: ${error.message}`);
  } finally {
    if (client) {
      if (locked) {
        await client
          .query('SELECT pg_advisory_unlock(hashtext($1))', [runner.ADVISORY_LOCK_KEY])
          .catch(() => {});
      }
      client.release();
    }
    ticking = false;
  }
}

async function start() {
  if (timer) return;
  runtime.startedAt = new Date();
  try {
    await runner.recoverStaleJobs();
    await ensureSchedule();
  } catch (error) {
    runtime.lastError = error.message;
    logger.error(`Research scheduler could not start cleanly: ${error.message}`);
  }
  timer = setInterval(tick, TICK_MS);
  logger.info(`Research scheduler started (${config.research.intervalHours}h default interval).`);
  tick();
}

async function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}

/** Nudges the scheduler after a manual job is queued. */
function kick() {
  tick();
}

function getRuntimeStatus() {
  return { ...runtime, schedulerActive: Boolean(timer), tickMs: TICK_MS };
}

module.exports = { start, stop, kick, tick, getRuntimeStatus, ensureSchedule };
