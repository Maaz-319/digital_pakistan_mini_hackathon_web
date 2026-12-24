'use strict';

const { query, withTransaction } = require('../db/pool');
const { notFound, conflict, validation } = require('../lib/errors');
const { truncate } = require('../research/extractors/text');

const SOURCE_TYPES = ['rss', 'json_api', 'html', 'search_provider', 'manual'];
const SOURCE_PURPOSES = ['mandi', 'opportunity', 'both'];
const RELIABILITY = ['official', 'news', 'marketplace', 'industry', 'research', 'other'];

function credentialConfigured(source) {
  if (!source.requires_credentials) return true;
  if (!source.credential_env_var) return false;
  return Boolean(process.env[source.credential_env_var]);
}

function presentSource(source) {
  return {
    ...source,
    credentialConfigured: credentialConfigured(source),
  };
}

async function listSources() {
  const { rows } = await query(
    `SELECT id, key, name, description, source_type, purpose, base_url, config,
            is_enabled, requires_credentials, credential_env_var, reliability,
            last_checked_at, last_success_at, last_error, consecutive_failures,
            created_at, updated_at
       FROM research_sources
      ORDER BY id`
  );
  return rows.map(presentSource);
}

function validateSourceConfig(config) {
  if (config === undefined) return undefined;
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    throw validation('config must be a JSON object.', { field: 'config' });
  }
  const serialized = JSON.stringify(config);
  if (serialized.length > 50_000) {
    throw validation('config is too large (max 50 KB).', { field: 'config' });
  }
  return config;
}

async function createSource(input) {
  if (input.requiresCredentials && !input.credentialEnvVar) {
    throw validation('A credential environment variable name is required for this source.', {
      field: 'credentialEnvVar',
    });
  }
  if (input.isEnabled && input.requiresCredentials) {
    if (!process.env[input.credentialEnvVar]) {
      throw validation(
        `Cannot enable this source: ${input.credentialEnvVar} is not set in the server environment.`,
        { field: 'credentialEnvVar' }
      );
    }
  }
  try {
    const { rows } = await query(
      `INSERT INTO research_sources
         (key, name, description, source_type, purpose, base_url, config, is_enabled,
          requires_credentials, credential_env_var, reliability)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        input.key,
        input.name,
        input.description || null,
        input.sourceType,
        input.purpose || 'both',
        input.baseUrl,
        JSON.stringify(input.config || {}),
        Boolean(input.isEnabled),
        Boolean(input.requiresCredentials),
        input.credentialEnvVar || null,
        input.reliability || 'other',
      ]
    );
    return presentSource(rows[0]);
  } catch (error) {
    if (error.code === '23505') throw conflict('A source with this key already exists.');
    throw error;
  }
}

async function updateSource(id, patch) {
  return withTransaction(async (client) => {
    const existing = await client.query('SELECT * FROM research_sources WHERE id = $1 FOR UPDATE', [id]);
    if (existing.rows.length === 0) throw notFound('Research source not found.');
    const source = existing.rows[0];

    const requiresCredentials = patch.requiresCredentials ?? source.requires_credentials;
    const credentialEnvVar = patch.credentialEnvVar ?? source.credential_env_var;
    const isEnabled = patch.isEnabled ?? source.is_enabled;
    if (isEnabled && requiresCredentials && credentialEnvVar && !process.env[credentialEnvVar]) {
      throw validation(
        `Cannot enable this source: ${credentialEnvVar} is not set in the server environment.`,
        { field: 'credentialEnvVar' }
      );
    }

    const { rows } = await client.query(
      `UPDATE research_sources
          SET name = COALESCE($2, name),
              description = COALESCE($3, description),
              purpose = COALESCE($4, purpose),
              base_url = COALESCE($5, base_url),
              config = COALESCE($6, config),
              is_enabled = COALESCE($7, is_enabled),
              requires_credentials = COALESCE($8, requires_credentials),
              credential_env_var = COALESCE($9, credential_env_var),
              reliability = COALESCE($10, reliability)
        WHERE id = $1
        RETURNING *`,
      [
        id,
        patch.name ?? null,
        patch.description ?? null,
        patch.purpose ?? null,
        patch.baseUrl ?? null,
        patch.config === undefined ? null : JSON.stringify(patch.config),
        patch.isEnabled ?? null,
        patch.requiresCredentials ?? null,
        patch.credentialEnvVar ?? null,
        patch.reliability ?? null,
      ]
    );
    return presentSource(rows[0]);
  });
}

async function deleteSource(id) {
  try {
    const result = await query('DELETE FROM research_sources WHERE id = $1', [id]);
    if (result.rowCount === 0) throw notFound('Research source not found.');
  } catch (error) {
    if (error.code === '23503') {
      throw conflict('This source has collected records. Disable it instead of deleting it.');
    }
    throw error;
  }
}

async function listJobs({ limit = 25 } = {}) {
  const { rows } = await query(
    `SELECT j.id, j.job_type, j.trigger, j.status, j.scheduled_for, j.started_at,
            j.finished_at, j.sources_total, j.sources_checked, j.sources_failed,
            j.records_found, j.records_inserted, j.records_updated, j.records_skipped,
            j.error_summary, j.created_at, u.display_name AS triggered_by
       FROM research_jobs j
       LEFT JOIN users u ON u.id = j.triggered_by_user_id
      ORDER BY j.id DESC
      LIMIT $1`,
    [limit]
  );
  return rows;
}

async function getJob(id) {
  const { rows } = await query('SELECT * FROM research_jobs WHERE id = $1', [id]);
  if (rows.length === 0) throw notFound('Research job not found.');
  const coverage = await query(
    `SELECT cl.status, count(*)::int AS count, sum(cl.records_found)::int AS records
       FROM research_coverage_logs cl WHERE cl.job_id = $1
      GROUP BY cl.status`,
    [id]
  );
  return { ...rows[0], coverageSummary: coverage.rows };
}

async function triggerJob({ jobType = 'full', userId }) {
  const busy = await query("SELECT id, status FROM research_jobs WHERE status IN ('pending','running') LIMIT 1");
  if (busy.rows.length > 0) {
    throw conflict(`A research job is already ${busy.rows[0].status} (#${busy.rows[0].id}). Wait for it to finish.`);
  }
  const { rows } = await query(
    `INSERT INTO research_jobs (job_type, trigger, status, scheduled_for, triggered_by_user_id)
     VALUES ($1, 'manual', 'pending', now(), $2)
     RETURNING id, job_type, status, scheduled_for, created_at`,
    [jobType, userId]
  );
  return rows[0];
}

async function getSchedule() {
  const { rows } = await query(
    `SELECT id, interval_hours, next_run_at, last_run_at, last_job_id, is_paused, updated_at
       FROM research_schedule WHERE id = 1`
  );
  return rows[0] || null;
}

async function updateSchedule({ intervalHours, isPaused, runNow }) {
  const { rows } = await query(
    `UPDATE research_schedule
        SET interval_hours = COALESCE($1, interval_hours),
            is_paused = COALESCE($2, is_paused),
            next_run_at = CASE
              WHEN $3::boolean THEN now()
              WHEN $1 IS NOT NULL AND is_paused = false THEN now() + ($1 || ' hours')::interval
              ELSE next_run_at
            END
      WHERE id = 1
      RETURNING id, interval_hours, next_run_at, last_run_at, last_job_id, is_paused, updated_at`,
    [intervalHours ?? null, isPaused ?? null, Boolean(runNow)]
  );
  return rows[0];
}

async function verifyOpportunity(opportunityId, { status, notes, sourceUrl }, adminUserId) {
  return withTransaction(async (client) => {
    const opportunity = await client.query('SELECT id FROM investment_opportunities WHERE id = $1 FOR UPDATE', [
      opportunityId,
    ]);
    if (opportunity.rows.length === 0) throw notFound('Opportunity not found.');

    const record = await client.query(
      `INSERT INTO verification_records
         (opportunity_id, verifier_type, verified_by_user_id, status, notes, source_url)
       VALUES ($1,'admin',$2,$3,$4,$5)
       RETURNING *`,
      [opportunityId, adminUserId, status, notes || null, sourceUrl || null]
    );

    if (status === 'verified') {
      await client.query('UPDATE investment_opportunities SET last_verified_at = now() WHERE id = $1', [
        opportunityId,
      ]);
    }
    return record.rows[0];
  });
}

async function listAdminSettings() {
  const { rows } = await query('SELECT key, value, updated_at FROM admin_settings ORDER BY key');
  return rows;
}

async function setAdminSetting(key, value, adminUserId) {
  const { rows } = await query(
    `INSERT INTO admin_settings (key, value, updated_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now()
     RETURNING key, value, updated_at`,
    [key, JSON.stringify(value), adminUserId]
  );
  return rows[0];
}

module.exports = {
  SOURCE_TYPES,
  SOURCE_PURPOSES,
  RELIABILITY,
  listSources,
  createSource,
  updateSource,
  deleteSource,
  validateSourceConfig,
  listJobs,
  getJob,
  triggerJob,
  getSchedule,
  updateSchedule,
  verifyOpportunity,
  listAdminSettings,
  setAdminSetting,
};
