'use strict';

const { query } = require('../db/pool');
const logger = require('../lib/logger');
const { runMandiSource } = require('./mandi-pipeline');
const {
  runOpportunitySource,
  runSearchResearch,
  loadGeoIndex,
  loadCategories,
} = require('./opportunity-pipeline');
const config = require('../config');

const ADVISORY_LOCK_KEY = 'hisaabhub:research';

function purposesFor(jobType) {
  if (jobType === 'mandi') return ['mandi'];
  if (jobType === 'opportunities') return ['opportunity'];
  return ['mandi', 'opportunity'];
}

/** Marks jobs abandoned by a crashed process as failed (never as success). */
async function recoverStaleJobs() {
  const result = await query(
    `UPDATE research_jobs
        SET status = 'failed',
            finished_at = now(),
            error_summary = 'Research process stopped without completing; job recovered as failed.'
      WHERE status = 'running'
        AND COALESCE(heartbeat_at, started_at, created_at) < now() - interval '30 minutes'`
  );
  if (result.rowCount > 0) {
    logger.warn(`Recovered ${result.rowCount} stale research job(s) as failed.`);
  }
  return result.rowCount;
}

/**
 * Claims the next pending job. Must run on a client that holds the advisory
 * lock. FOR UPDATE SKIP LOCKED keeps concurrent workers from double-claiming.
 */
async function claimNextJob(client) {
  const { rows } = await client.query(
    `UPDATE research_jobs
        SET status = 'running', started_at = now(), heartbeat_at = now()
      WHERE id = (
        SELECT id FROM research_jobs
         WHERE status = 'pending'
         ORDER BY scheduled_for ASC, id ASC
         LIMIT 1
         FOR UPDATE SKIP LOCKED
      )
      RETURNING *`
  );
  return rows[0] || null;
}

async function updateSourceSuccess(sourceId) {
  await query(
    `UPDATE research_sources
        SET last_checked_at = now(), last_success_at = now(),
            consecutive_failures = 0, last_error = NULL
      WHERE id = $1`,
    [sourceId]
  );
}

async function updateSourceFailure(sourceId, message) {
  await query(
    `UPDATE research_sources
        SET last_checked_at = now(),
            consecutive_failures = consecutive_failures + 1,
            last_error = $2
      WHERE id = $1`,
    [sourceId, String(message).slice(0, 1000)]
  );
}

async function logCoverage({ jobId, sourceId, queryText, recordsFound, status, notes, startedAt }) {
  await query(
    `INSERT INTO research_coverage_logs
       (job_id, source_id, query, records_found, status, notes, started_at, finished_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,now())`,
    [jobId, sourceId, queryText, recordsFound, status, notes ? String(notes).slice(0, 1000) : null, startedAt]
  );
}

/**
 * Executes a claimed job to real completion and records actual coverage.
 * The job status is never set to completed unless every source succeeded.
 */
async function executeJob(job, lockClient) {
  const startedAt = new Date();
  logger.info(`Research job #${job.id} started (${job.job_type}/${job.trigger}).`);

  const purposes = purposesFor(job.job_type);
  const sources = await query(
    `SELECT * FROM research_sources
      WHERE is_enabled = true AND purpose = ANY($1::text[])
      ORDER BY id`,
    [purposes]
  );

  await lockClient.query('UPDATE research_jobs SET sources_total = $2, heartbeat_at = now() WHERE id = $1', [
    job.id,
    sources.rows.length,
  ]);

  let geoIndex = null;
  let categories = [];
  const sourceResults = [];
  let sourcesChecked = 0;
  let sourcesFailed = 0;
  let recordsFound = 0;
  let recordsInserted = 0;
  let recordsUpdated = 0;
  let recordsSkipped = 0;

  for (const source of sources.rows) {
    await lockClient.query('UPDATE research_jobs SET heartbeat_at = now() WHERE id = $1', [job.id]);
    const startedSourceAt = new Date();
    const pipelines = [];
    if (purposes.includes('mandi') && ['mandi', 'both'].includes(source.purpose)) pipelines.push('mandi');
    if (purposes.includes('opportunity') && ['opportunity', 'both'].includes(source.purpose)) {
      pipelines.push(source.source_type === 'search_provider' ? 'search' : 'opportunity');
    }
    if (pipelines.length === 0) continue;

    for (const pipeline of pipelines) {
      sourcesChecked += 1;
      try {
        let stats;
        if (pipeline === 'mandi') {
          stats = await runMandiSource(source);
          recordsFound += stats.found;
          recordsInserted += stats.inserted;
          recordsSkipped += stats.duplicates + stats.rejected;
          await logCoverage({
            jobId: job.id,
            sourceId: source.id,
            queryText: 'mandi price collection',
            recordsFound: stats.inserted,
            status: 'completed',
            notes: `${stats.found} parsed, ${stats.inserted} stored, ${stats.duplicates} duplicates, ${stats.rejected} rejected`,
            startedAt: startedSourceAt,
          });
        } else if (pipeline === 'search') {
          if (!geoIndex) geoIndex = await loadGeoIndex();
          if (categories.length === 0) categories = await loadCategories();
          stats = await runSearchResearch({
            source,
            jobId: job.id,
            geoIndex,
            categories,
            maxQueries: config.research.maxQueriesPerCycle,
          });
          recordsFound += stats.found;
          recordsInserted += stats.inserted;
          recordsUpdated += stats.updated;
          recordsSkipped += stats.rejected;
        } else {
          if (!geoIndex) geoIndex = await loadGeoIndex();
          if (categories.length === 0) categories = await loadCategories();
          stats = await runOpportunitySource({ source, jobId: job.id, geoIndex, categories });
          recordsFound += stats.found;
          recordsInserted += stats.inserted;
          recordsUpdated += stats.updated;
          recordsSkipped += stats.duplicates + stats.rejected;
          await logCoverage({
            jobId: job.id,
            sourceId: source.id,
            queryText: 'opportunity research',
            recordsFound: stats.inserted + stats.updated,
            status: 'completed',
            notes: `${stats.found} items found, ${stats.inserted} new, ${stats.updated} existing with new evidence, ${stats.rejected} rejected`,
            startedAt: startedSourceAt,
          });
        }

        await updateSourceSuccess(source.id);
        sourceResults.push({
          sourceId: String(source.id),
          key: source.key,
          name: source.name,
          pipeline,
          status: 'completed',
          found: stats.found,
          inserted: stats.inserted,
          updated: stats.updated,
          duplicates: stats.duplicates,
          rejected: stats.rejected,
          searches: stats.searches,
          rejections: stats.rejections || [],
        });
      } catch (error) {
        sourcesFailed += 1;
        logger.warn(`Source "${source.key}" (${pipeline}) failed: ${error.message}`);
        await updateSourceFailure(source.id, error.message);
        await logCoverage({
          jobId: job.id,
          sourceId: source.id,
          queryText: pipeline === 'mandi' ? 'mandi price collection' : 'opportunity research',
          recordsFound: 0,
          status: 'source_unavailable',
          notes: error.message,
          startedAt: startedSourceAt,
        });
        sourceResults.push({
          sourceId: String(source.id),
          key: source.key,
          name: source.name,
          pipeline,
          status: 'failed',
          error: String(error.message).slice(0, 500),
        });
      }
    }
  }

  let status;
  let errorSummary = null;
  if (sources.rows.length === 0) {
    status = 'partial';
    errorSummary = 'No enabled research sources are configured. Add sources in System Status.';
  } else if (sourcesFailed === sourcesChecked) {
    status = 'failed';
    errorSummary = 'Every configured source failed. See source errors for details.';
  } else if (sourcesFailed > 0) {
    status = 'partial';
    errorSummary = `${sourcesFailed} of ${sourcesChecked} source runs failed.`;
  } else {
    status = 'completed';
  }

  const stats = {
    durationsMs: Date.now() - startedAt.getTime(),
    sourceResults,
    searchProviderConfigured: Boolean(
      config.research.searchProvider && config.research.searchApiKey
    ),
    geographyLoaded: Boolean(geoIndex),
  };

  await lockClient.query(
    `UPDATE research_jobs
        SET status = $2, finished_at = now(), heartbeat_at = now(),
            sources_checked = $3, sources_failed = $4,
            records_found = $5, records_inserted = $6,
            records_updated = $7, records_skipped = $8,
            stats = $9, error_summary = $10
      WHERE id = $1`,
    [
      job.id,
      status,
      sourcesChecked,
      sourcesFailed,
      recordsFound,
      recordsInserted,
      recordsUpdated,
      recordsSkipped,
      JSON.stringify(stats),
      errorSummary,
    ]
  );

  await lockClient.query(
    `UPDATE research_schedule
        SET last_run_at = now(),
            last_job_id = $1,
            next_run_at = CASE
              WHEN is_paused THEN next_run_at
              WHEN $2 = 'schedule' THEN now() + (interval_hours || ' hours')::interval
              ELSE next_run_at
            END
      WHERE id = 1`,
    [job.id, job.trigger]
  );

  logger.info(
    `Research job #${job.id} finished: ${status} (${sourcesChecked} source runs, ${sourcesFailed} failed, ` +
      `${recordsInserted} records inserted).`
  );

  return { status, stats };
}

module.exports = {
  ADVISORY_LOCK_KEY,
  purposesFor,
  recoverStaleJobs,
  claimNextJob,
  executeJob,
};
