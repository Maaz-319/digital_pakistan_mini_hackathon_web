'use strict';

const { query } = require('../db/pool');
const { notFound } = require('../lib/errors');

const EMPTY_STATE = {
  title: 'NO DOCUMENTED AGRICULTURAL INVESTMENT OPPORTUNITY FOUND',
  body:
    'Our research engine could not identify a sufficiently supported agricultural investment opportunity ' +
    'for this tehsil from the sources checked. This does not mean no opportunities exist. HYDRA will ' +
    'continue monitoring available sources.',
};

const COVERAGE_LABELS = {
  completed: 'Research completed',
  partial: 'Research partially completed',
  no_results: 'No relevant opportunity found',
  source_unavailable: 'Source unavailable',
  pending: 'Research pending',
};

async function listCategories() {
  const { rows } = await query(
    `SELECT c.id, c.slug, c.name, c.group_name, c.description,
            count(o.id)::int AS opportunity_count
       FROM opportunity_categories c
       LEFT JOIN investment_opportunities o ON o.category_id = c.id
      GROUP BY c.id
      ORDER BY c.group_name, c.name`
  );
  return rows;
}

async function tehsilContext(tehsilId) {
  const { rows } = await query(
    `SELECT t.id AS tehsil_id, t.name AS tehsil_name,
            d.id AS district_id, d.name AS district_name,
            p.id AS province_id, p.name AS province_name
       FROM tehsils t
       JOIN districts d ON d.id = t.district_id
       JOIN provinces p ON p.id = d.province_id
      WHERE t.id = $1`,
    [tehsilId]
  );
  if (rows.length === 0) throw notFound('Tehsil not found.');
  return rows[0];
}

const MATCH_LATERAL = `
  JOIN LATERAL (
    SELECT l.* FROM opportunity_locations l
     WHERE l.opportunity_id = o.id
       AND (
         l.tehsil_id = $1
         OR (l.coverage_level = 'district' AND l.district_id = $2)
         OR (l.coverage_level = 'province' AND l.province_id = $3)
         OR l.coverage_level = 'national'
       )
     ORDER BY CASE l.coverage_level
                WHEN 'tehsil' THEN 1 WHEN 'district' THEN 2
                WHEN 'province' THEN 3 ELSE 4 END
     LIMIT 1
  ) l ON true`;

async function opportunitiesForTehsil(context, { limit = 50, offset = 0 } = {}) {
  const params = [context.tehsil_id, context.district_id, context.province_id];
  const { rows } = await query(
    `SELECT o.id, o.title, o.summary, o.classification, o.coverage_level, o.status,
            o.source_url, o.published_at, o.discovered_at, o.last_verified_at, o.confidence,
            s.name AS source_name, s.reliability AS source_reliability,
            c.name AS category_name, c.group_name AS category_group,
            l.coverage_level AS match_scope,
            (SELECT count(*)::int FROM opportunity_evidence e WHERE e.opportunity_id = o.id) AS evidence_count,
            (SELECT count(*)::int FROM opportunity_financial_estimates f WHERE f.opportunity_id = o.id) AS estimate_count
       FROM investment_opportunities o
       ${MATCH_LATERAL}
       LEFT JOIN research_sources s ON s.id = o.source_id
       LEFT JOIN opportunity_categories c ON c.id = o.category_id
      ORDER BY (l.coverage_level = 'tehsil') DESC,
               o.published_at DESC NULLS LAST, o.id DESC
      LIMIT $4 OFFSET $5`,
    [...params, limit, offset]
  );

  const count = await query(
    `SELECT count(*)::int AS total
       FROM investment_opportunities o
       ${MATCH_LATERAL}`,
    params
  );

  return { items: rows, total: count.rows[0].total, limit, offset };
}

function deriveCoverageStatus(logs, recordsFound) {
  if (logs.length === 0) return 'pending';
  const statuses = new Set(logs.map((log) => log.status));
  const produced = recordsFound > 0 || logs.some((log) => Number(log.records_found) > 0);
  const ok = statuses.has('completed') || statuses.has('no_results');
  const failed = statuses.has('source_unavailable') || statuses.has('failed');

  if (statuses.size === 1 && statuses.has('pending')) return 'pending';
  if (ok && produced) return 'completed';
  if (ok) return failed || statuses.has('partial') ? 'partial' : 'no_results';
  if (failed) return 'source_unavailable';
  return 'partial';
}

async function researchSnapshot(context, recordsFound) {
  const { rows: logs } = await query(
    `SELECT cl.job_id, cl.source_id, cl.status, cl.records_found, cl.notes,
            cl.tehsil_id, cl.district_id, cl.province_id, cl.created_at, cl.finished_at,
            s.name AS source_name,
            j.status AS job_status, j.finished_at AS job_finished_at, j.trigger AS job_trigger
       FROM research_coverage_logs cl
       JOIN research_jobs j ON j.id = cl.job_id
       LEFT JOIN research_sources s ON s.id = cl.source_id
      WHERE (
              cl.tehsil_id = $1
           OR (cl.district_id = $2 AND cl.tehsil_id IS NULL)
           OR (cl.province_id = $3 AND cl.district_id IS NULL AND cl.tehsil_id IS NULL)
           OR (cl.province_id IS NULL AND cl.district_id IS NULL AND cl.tehsil_id IS NULL)
            )
      ORDER BY cl.created_at DESC
      LIMIT 300`,
    [context.tehsil_id, context.district_id, context.province_id]
  );

  const latestJobId = logs.length ? logs[0].job_id : null;
  const latestLogs = latestJobId ? logs.filter((log) => log.job_id === latestJobId) : [];
  const seen = new Set();
  const sourcesChecked = [];
  for (const log of latestLogs) {
    const key = `${log.source_id || 'none'}:${log.status}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sourcesChecked.push({
      name: log.source_name || 'Unknown source',
      status: log.status,
      scope:
        log.tehsil_id === context.tehsil_id && log.tehsil_id
          ? 'tehsil'
          : log.district_id === context.district_id && log.district_id
            ? 'district'
            : log.province_id === context.province_id && log.province_id
              ? 'province'
              : 'national',
      checkedAt: log.created_at,
    });
  }

  const lastSuccess = logs
    .filter((log) => ['completed', 'partial'].includes(log.job_status) && log.job_finished_at)
    .reduce((latest, log) => {
      const time = new Date(log.job_finished_at).getTime();
      return !latest || time > latest ? time : latest;
    }, null);

  const schedule = await query('SELECT next_run_at, last_run_at, interval_hours, is_paused FROM research_schedule WHERE id = 1');
  const coverageStatus = deriveCoverageStatus(latestLogs, recordsFound);

  return {
    coverageStatus,
    coverageLabel: COVERAGE_LABELS[coverageStatus],
    hasResearchStarted: logs.length > 0,
    sourcesChecked,
    latestJobId: latestJobId ? String(latestJobId) : null,
    lastSuccessfulResearchAt: lastSuccess ? new Date(lastSuccess).toISOString() : null,
    nextScheduledResearchAt: schedule.rows[0]?.next_run_at || null,
    researchPaused: schedule.rows[0]?.is_paused || false,
    intervalHours: schedule.rows[0]?.interval_hours || null,
    recordsFound,
  };
}

async function explorerForTehsil(tehsilId) {
  const context = await tehsilContext(tehsilId);
  const opportunities = await opportunitiesForTehsil(context, { limit: 50 });
  const research = await researchSnapshot(context, opportunities.total);

  return {
    location: {
      province: { id: String(context.province_id), name: context.province_name },
      district: { id: String(context.district_id), name: context.district_name },
      tehsil: { id: String(context.tehsil_id), name: context.tehsil_name },
    },
    opportunities: opportunities.items,
    counts: {
      total: opportunities.total,
      tehsilVerified: opportunities.items.filter((item) => item.match_scope === 'tehsil').length,
      districtRelevant: opportunities.items.filter((item) => item.match_scope === 'district').length,
      provinceRelevant: opportunities.items.filter((item) => item.match_scope === 'province').length,
      national: opportunities.items.filter((item) => item.match_scope === 'national').length,
    },
    research,
    emptyState: opportunities.total === 0 ? EMPTY_STATE : null,
    notice:
      'Results include tehsil-verified records plus clearly labelled district, province and national records. ' +
      'District-level information is never shown as tehsil-exclusive.',
  };
}

async function getOpportunity(id) {
  const { rows } = await query(
    `SELECT o.*, s.name AS source_name, s.reliability AS source_reliability,
            c.name AS category_name, c.group_name AS category_group,
            p.title AS project_title, p.agency AS project_agency
       FROM investment_opportunities o
       LEFT JOIN research_sources s ON s.id = o.source_id
       LEFT JOIN opportunity_categories c ON c.id = o.category_id
       LEFT JOIN agricultural_projects p ON p.id = o.project_id
      WHERE o.id = $1`,
    [id]
  );
  if (rows.length === 0) throw notFound('Opportunity not found.');
  const opportunity = rows[0];

  const [locations, evidence, estimates, verifications] = await Promise.all([
    query(
      `SELECT l.id, l.coverage_level, l.evidence_text,
              p.id AS province_id, p.name AS province_name,
              d.id AS district_id, d.name AS district_name,
              t.id AS tehsil_id, t.name AS tehsil_name
         FROM opportunity_locations l
         LEFT JOIN provinces p ON p.id = l.province_id
         LEFT JOIN districts d ON d.id = l.district_id
         LEFT JOIN tehsils t ON t.id = l.tehsil_id
        WHERE l.opportunity_id = $1
        ORDER BY CASE l.coverage_level WHEN 'tehsil' THEN 1 WHEN 'district' THEN 2
                                       WHEN 'province' THEN 3 ELSE 4 END`,
      [id]
    ),
    query(
      `SELECT e.id, e.source_url, e.title, e.published_at, e.collected_at,
              e.evidence_type, e.excerpt, s.name AS source_name
         FROM opportunity_evidence e
         LEFT JOIN research_sources s ON s.id = e.source_id
        WHERE e.opportunity_id = $1
        ORDER BY e.collected_at DESC`,
      [id]
    ),
    query(
      `SELECT id, estimate_type, amount_min, amount_max, currency, basis, created_at
         FROM opportunity_financial_estimates
        WHERE opportunity_id = $1
        ORDER BY estimate_type`,
      [id]
    ),
    query(
      `SELECT v.id, v.verifier_type, v.status, v.notes, v.source_url, v.verified_at,
              u.display_name AS verified_by
         FROM verification_records v
         LEFT JOIN users u ON u.id = v.verified_by_user_id
        WHERE v.opportunity_id = $1
        ORDER BY v.verified_at DESC`,
      [id]
    ),
  ]);

  return {
    ...opportunity,
    locations: locations.rows,
    evidence: evidence.rows,
    financialEstimates: estimates.rows,
    verificationRecords: verifications.rows,
    financialNotes: {
      capital:
        estimates.rows.some((estimate) => estimate.estimate_type === 'capital')
          ? null
          : 'Investment amount not verified.',
      revenue:
        estimates.rows.some((estimate) =>
          ['monthly_revenue', 'annual_profit'].includes(estimate.estimate_type)
        )
          ? null
          : 'Expected revenue information unavailable.',
    },
  };
}

async function listOpportunities({ categoryId, provinceId, classification, limit = 50, offset = 0 } = {}) {
  const conditions = [];
  const params = [];
  if (categoryId) {
    params.push(categoryId);
    conditions.push(`o.category_id = $${params.length}`);
  }
  if (classification) {
    params.push(classification);
    conditions.push(`o.classification = $${params.length}`);
  }
  if (provinceId) {
    params.push(provinceId);
    conditions.push(
      `EXISTS (SELECT 1 FROM opportunity_locations l WHERE l.opportunity_id = o.id AND l.province_id = $${params.length})`
    );
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `SELECT o.id, o.title, o.classification, o.coverage_level, o.status,
            o.source_url, o.published_at, o.last_verified_at,
            s.name AS source_name, c.name AS category_name
       FROM investment_opportunities o
       LEFT JOIN research_sources s ON s.id = o.source_id
       LEFT JOIN opportunity_categories c ON c.id = o.category_id
       ${where}
      ORDER BY o.published_at DESC NULLS LAST, o.id DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );
  return { items: rows, limit, offset };
}

module.exports = {
  EMPTY_STATE,
  COVERAGE_LABELS,
  listCategories,
  explorerForTehsil,
  getOpportunity,
  listOpportunities,
  deriveCoverageStatus,
};
