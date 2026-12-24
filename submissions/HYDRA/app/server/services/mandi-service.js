'use strict';

const { query, withTransaction } = require('../db/pool');
const { notFound } = require('../lib/errors');
const config = require('../config');

const staleDays = Math.max(1, Math.ceil(config.mandi.staleAfterHours / 24));

function decorate(row) {
  const reported = new Date(`${String(row.reported_on).slice(0, 10)}T00:00:00Z`);
  const ageDays = Math.floor((Date.now() - reported.getTime()) / 86400000);
  return {
    ...row,
    isStale: ageDays > staleDays,
    ageDays,
    staleAfterHours: config.mandi.staleAfterHours,
  };
}

/**
 * Latest verified observation per crop/unit for the selected market(s), from
 * the mandi_latest_prices view. This is what a user sees after picking a
 * region or mandi.
 */
async function listLatestVerified(filters = {}) {
  const conditions = ["p.verification_status = 'verified'"];
  const params = [];
  if (filters.crop) {
    params.push(filters.crop);
    conditions.push(`p.crop_slug = $${params.length}`);
  }
  if (filters.provinceId) {
    params.push(filters.provinceId);
    conditions.push(`p.province_id = $${params.length}`);
  }
  if (filters.districtId) {
    params.push(filters.districtId);
    conditions.push(`p.district_id = $${params.length}`);
  }
  if (filters.marketId) {
    params.push(filters.marketId);
    conditions.push(`p.market_id = $${params.length}`);
  }
  const where = `WHERE ${conditions.join(' AND ')}`;
  const limit = filters.limit || 50;
  const offset = filters.offset || 0;

  const [{ rows }, count] = await Promise.all([
    query(
      `SELECT p.* FROM mandi_latest_prices p
        ${where}
        ORDER BY p.reported_on DESC, p.market_name, p.crop_name
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
    query(`SELECT count(*)::int AS total FROM mandi_latest_prices p ${where}`, params),
  ]);
  return { items: rows.map(decorate), total: count.rows[0].total, limit, offset, latest: true };
}

async function listPrices(filters = {}) {
  // The default Mandi view is "latest per crop"; explicit date ranges or
  // non-verified review statuses use the full historical table.
  if (filters.latest && !filters.from && !filters.to && (!filters.status || filters.status === 'verified')) {
    return listLatestVerified(filters);
  }
  const conditions = [];
  const params = [];

  if (filters.status === 'pending') {
    conditions.push("p.verification_status = 'pending'");
  } else if (filters.status === 'rejected') {
    conditions.push("p.verification_status = 'rejected'");
  } else if (filters.status === 'all') {
    conditions.push("p.verification_status <> 'rejected'");
  } else {
    conditions.push("p.verification_status = 'verified'");
  }
  if (filters.crop) {
    params.push(filters.crop);
    conditions.push(`p.crop_slug = $${params.length}`);
  }
  if (filters.provinceId) {
    params.push(filters.provinceId);
    conditions.push(`m.province_id = $${params.length}`);
  }
  if (filters.districtId) {
    params.push(filters.districtId);
    conditions.push(`m.district_id = $${params.length}`);
  }
  if (filters.marketId) {
    params.push(filters.marketId);
    conditions.push(`p.market_id = $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    conditions.push(`p.reported_on >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    conditions.push(`p.reported_on <= $${params.length}`);
  }

  const limit = filters.limit || 50;
  const offset = filters.offset || 0;
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [{ rows }, count] = await Promise.all([
    query(
      `SELECT p.id, p.crop_name, p.crop_slug, p.quality, p.unit,
              p.price_min, p.price_max, p.price_modal, p.currency,
              p.reported_on, p.collected_at, p.last_verified_at,
              p.verification_status, p.source_url,
              m.id AS market_id, m.name AS market_name,
              pr.id AS province_id, pr.name AS province_name,
              d.id AS district_id, d.name AS district_name,
              t.id AS tehsil_id, t.name AS tehsil_name,
              s.name AS source_name, s.reliability AS source_reliability
         FROM mandi_prices p
         JOIN mandi_markets m ON m.id = p.market_id
         JOIN provinces pr ON pr.id = m.province_id
         JOIN districts d ON d.id = m.district_id
         LEFT JOIN tehsils t ON t.id = m.tehsil_id
         JOIN research_sources s ON s.id = p.source_id
         ${where}
        ORDER BY p.reported_on DESC, p.collected_at DESC, p.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    ),
    query(
      `SELECT count(*)::int AS total
         FROM mandi_prices p
         JOIN mandi_markets m ON m.id = p.market_id
         ${where}`,
      params
    ),
  ]);

  return { items: rows.map(decorate), total: count.rows[0].total, limit, offset };
}

async function listCrops() {
  const { rows } = await query(
    `SELECT crop_slug, MIN(crop_name) AS crop_name, count(*)::int AS records
       FROM mandi_prices
      WHERE verification_status = 'verified'
      GROUP BY crop_slug
      ORDER BY crop_name`
  );
  return rows;
}

async function listMarkets() {
  const { rows } = await query(
    `SELECT m.id, m.name, pr.id AS province_id, pr.name AS province_name,
            d.id AS district_id, d.name AS district_name,
            t.id AS tehsil_id, t.name AS tehsil_name
       FROM mandi_markets m
       JOIN provinces pr ON pr.id = m.province_id
       JOIN districts d ON d.id = m.district_id
       LEFT JOIN tehsils t ON t.id = m.tehsil_id
      ORDER BY pr.name, d.name, m.name`
  );
  return rows;
}

async function overview({ includeReview = false } = {}) {
  const { rows } = await query(
    `SELECT
        (SELECT count(*)::int FROM mandi_prices WHERE verification_status = 'verified') AS verified_count,
        (SELECT count(*)::int FROM mandi_prices WHERE verification_status = 'pending') AS pending_count,
        (SELECT count(*)::int FROM mandi_prices) AS total_count,
        (SELECT count(*)::int FROM mandi_markets) AS market_count,
        (SELECT max(collected_at) FROM mandi_prices) AS last_collected_at,
        (SELECT max(reported_on) FROM mandi_prices WHERE verification_status = 'verified') AS latest_report_date`
  );

  const latest = await query(
    `SELECT * FROM mandi_latest_prices ORDER BY reported_on DESC, collected_at DESC LIMIT 8`
  );

  const stale = await query(
    `SELECT count(*)::int AS count FROM mandi_latest_prices
      WHERE reported_on < CURRENT_DATE - $1::int`,
    [staleDays]
  );

  const summary = rows[0];
  return {
    ...summary,
    pending_count: includeReview ? summary.pending_count : undefined,
    staleLatestCount: stale.rows[0].count,
    staleAfterHours: config.mandi.staleAfterHours,
    latest: latest.rows.map(decorate),
    hasData: summary.verified_count > 0,
  };
}

/**
 * Market comparison, only within compatible groups: same crop, quality, unit
 * and reporting date. Incompatible observations are never compared.
 */
async function comparison({ cropSlug }) {
  const { rows } = await query(
    `SELECT p.crop_name, p.crop_slug, p.quality, p.unit, p.reported_on,
            p.price_min, p.price_max, p.price_modal, p.source_url,
            m.name AS market_name, d.name AS district_name, pr.name AS province_name,
            s.name AS source_name
       FROM mandi_prices p
       JOIN mandi_markets m ON m.id = p.market_id
       JOIN districts d ON d.id = m.district_id
       JOIN provinces pr ON pr.id = m.province_id
       JOIN research_sources s ON s.id = p.source_id
      WHERE p.verification_status = 'verified'
        AND p.crop_slug = $1
        AND p.reported_on = (
          SELECT max(p2.reported_on) FROM mandi_prices p2
           WHERE p2.verification_status = 'verified' AND p2.crop_slug = $1
        )
      ORDER BY p.unit, p.quality NULLS FIRST, p.price_modal DESC NULLS LAST`,
    [cropSlug]
  );

  const groups = new Map();
  for (const row of rows) {
    const key = [row.crop_slug, row.quality || '', row.unit, String(row.reported_on).slice(0, 10)].join('|');
    if (!groups.has(key)) {
      groups.set(key, {
        cropSlug: row.crop_slug,
        cropName: row.crop_name,
        quality: row.quality,
        unit: row.unit,
        reportedOn: String(row.reported_on).slice(0, 10),
        markets: [],
      });
    }
    groups.get(key).markets.push({
      marketName: row.market_name,
      districtName: row.district_name,
      provinceName: row.province_name,
      priceMin: row.price_min,
      priceMax: row.price_max,
      priceModal: row.price_modal,
      sourceName: row.source_name,
      sourceUrl: row.source_url,
    });
  }

  return {
    cropSlug,
    groups: [...groups.values()],
    compatibleOnly: true,
    note: 'Only observations with identical crop, quality, unit and reporting date are grouped together.',
  };
}

async function pendingForReview(limit = 100) {
  const { rows } = await query(
    `SELECT p.id, p.crop_name, p.unit, p.price_min, p.price_max, p.price_modal,
            p.reported_on, p.collected_at, p.source_url, p.raw_record,
            m.name AS market_name, d.name AS district_name,
            s.name AS source_name
       FROM mandi_prices p
       JOIN mandi_markets m ON m.id = p.market_id
       JOIN districts d ON d.id = m.district_id
       JOIN research_sources s ON s.id = p.source_id
      WHERE p.verification_status = 'pending'
      ORDER BY p.collected_at DESC
      LIMIT $1`,
    [limit]
  );
  return rows;
}

/** Verifies or rejects many pending prices in one transaction. */
async function bulkVerifyPrices(ids, adminUserId, decision) {
  return withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE mandi_prices
          SET verification_status = $2,
              verified_by = $3,
              verified_at = now(),
              last_verified_at = now()
        WHERE id = ANY($1::bigint[]) AND verification_status = 'pending'
        RETURNING id`,
      [ids, decision, adminUserId]
    );
    return { updated: rows.length, ids: rows.map((row) => row.id), decision };
  });
}

async function verifyPrice(priceId, adminUserId, decision) {
  const { rows } = await query(
    `UPDATE mandi_prices
        SET verification_status = $2,
            verified_by = $3,
            verified_at = now(),
            last_verified_at = now()
      WHERE id = $1 AND verification_status = 'pending'
      RETURNING id, verification_status`,
    [priceId, decision, adminUserId]
  );
  if (rows.length === 0) throw notFound('Pending mandi price not found.');
  return rows[0];
}

module.exports = {
  listPrices,
  listCrops,
  listMarkets,
  overview,
  comparison,
  pendingForReview,
  verifyPrice,
  bulkVerifyPrices,
};
