'use strict';

const path = require('node:path');
const config = require('../config');
const db = require('../db/pool');
const scheduler = require('../research/scheduler');

const pkg = require(path.join(__dirname, '..', '..', 'package.json'));

function sourceAvailability(source, credentialConfigured) {
  if (!source.is_enabled) return 'disabled';
  if (source.requires_credentials && !credentialConfigured) return 'not_configured';
  if (source.consecutive_failures > 0) return 'degraded';
  if (source.last_success_at) return 'available';
  return 'configured';
}

async function getSystemStatus() {
  const database = await db.checkDatabase();
  const schema = database.connected
    ? await db.getSchemaStatus()
    : { migrated: false, appliedMigrations: 0 };

  let schedule = null;
  let counts = null;
  let sources = [];
  let jobs = [];
  let pendingMandi = 0;

  if (database.connected && schema.migrated) {
    const [scheduleResult, countsResult, sourcesResult, jobsResult] = await Promise.all([
      db.query('SELECT interval_hours, next_run_at, last_run_at, last_job_id, is_paused FROM research_schedule WHERE id = 1'),
      db.query(`SELECT
          (SELECT count(*)::int FROM users) AS users,
          (SELECT count(*)::int FROM farms) AS farms,
          (SELECT count(*)::int FROM crops) AS crops,
          (SELECT count(*)::int FROM finance_transactions) AS transactions,
          (SELECT count(*)::int FROM mandi_markets) AS mandi_markets,
          (SELECT count(*)::int FROM mandi_prices) AS mandi_prices,
          (SELECT count(*)::int FROM mandi_prices WHERE verification_status = 'pending') AS mandi_pending,
          (SELECT count(*)::int FROM mandi_prices WHERE verification_status = 'verified') AS mandi_verified,
          (SELECT count(*)::int FROM research_sources) AS sources,
          (SELECT count(*)::int FROM research_sources WHERE is_enabled) AS enabled_sources,
          (SELECT count(*)::int FROM investment_opportunities) AS opportunities,
          (SELECT count(*)::int FROM collected_articles) AS articles,
          (SELECT count(*)::int FROM research_jobs) AS total_jobs,
          (SELECT count(*)::int FROM research_jobs WHERE status = 'failed') AS failed_jobs`),
      db.query(`SELECT id, key, name, source_type, purpose, is_enabled, requires_credentials,
                       credential_env_var, reliability, last_checked_at, last_success_at,
                       last_error, consecutive_failures
                  FROM research_sources ORDER BY id`),
      db.query(`SELECT id, job_type, trigger, status, started_at, finished_at, sources_checked,
                       sources_failed, records_inserted, error_summary
                  FROM research_jobs ORDER BY id DESC LIMIT 8`),
    ]);

    schedule = scheduleResult.rows[0] || null;
    counts = countsResult.rows[0];
    pendingMandi = counts.mandi_pending;
    sources = sourcesResult.rows.map((source) => {
      const credentialConfigured =
        !source.requires_credentials ||
        Boolean(source.credential_env_var && process.env[source.credential_env_var]);
      return {
        ...source,
        credentialConfigured,
        availability: sourceAvailability(source, credentialConfigured),
      };
    });
    jobs = jobsResult.rows;
  }

  const worker = scheduler.getRuntimeStatus();
  const searchConfigured = Boolean(config.research.searchProvider && config.research.searchApiKey);

  return {
    application: {
      name: 'HisaabHub',
      version: pkg.version,
      environment: config.env,
      timezone: config.timezone,
      serverTime: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    },
    database: {
      status: database.connected ? 'connected' : 'disconnected',
      ...database,
      migrated: schema.migrated,
      appliedMigrations: schema.appliedMigrations,
    },
    research: {
      workerEnabled: config.research.workerEnabled,
      worker: {
        schedulerActive: worker.schedulerActive,
        running: worker.running,
        lastTickAt: worker.lastTickAt,
        lastJobId: worker.lastJobId,
        lastError: worker.lastError,
      },
      schedule: schedule
        ? {
            intervalHours: schedule.interval_hours,
            nextRunAt: schedule.next_run_at,
            lastRunAt: schedule.last_run_at,
            lastJobId: schedule.last_job_id,
            isPaused: schedule.is_paused,
          }
        : null,
      searchProvider: {
        name: config.research.searchProvider || null,
        configured: searchConfigured,
        status: searchConfigured ? 'configured' : 'not_configured',
      },
      sources,
      lastJob: jobs[0] || null,
      recentJobs: jobs,
      pendingMandiReview: pendingMandi,
    },
    counts,
    configurationGaps: config.missingConfiguration(),
  };
}

module.exports = { getSystemStatus, sourceAvailability };
