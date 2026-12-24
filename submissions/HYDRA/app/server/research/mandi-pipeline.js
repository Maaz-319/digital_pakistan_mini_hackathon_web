'use strict';

/**
 * Mandi price collection.
 *
 * Supported source configurations (see docs/DATA_COLLECTION.md):
 *  - JSON API with `mandiMapping` (field mapping per record)
 *  - HTML table with `tableSelector` + `mandiMapping.columns`
 *  - RSS/HTML/JSON articles with `fixedMarket` + `crops` (conservative text mode)
 *
 * Nothing is guessed: a record without a market resolvable to a district, a
 * unit, and an explicit reporting date is rejected and counted, never stored.
 */

const cheerio = require('cheerio');
const { withTransaction, query } = require('../db/pool');
const { fetchUrl } = require('./source-fetcher');
const { collectSourceItems, getPath } = require('./collectors');
const { slugify, truncate, sha256 } = require('./extractors/text');

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

function isoDate(year, month, day) {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

/**
 * Parses explicit date formats. Slash dates follow the Pakistani convention
 * DD/MM/YYYY; ambiguous values are not silently reinterpreted.
 */
function parseExactDate(text) {
  let m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return isoDate(Number(m[1]), Number(m[2]), Number(m[3]));

  m = text.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (m) return isoDate(Number(m[3]), Number(m[2]), Number(m[1]));

  m = text.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/);
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    return month ? isoDate(Number(m[3]), month, Number(m[1])) : null;
  }

  m = text.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m) {
    const month = MONTHS[m[1].slice(0, 3).toLowerCase()];
    return month ? isoDate(Number(m[3]), month, Number(m[2])) : null;
  }
  return null;
}

/**
 * Parses a date value. Accepts a bare date or an explicit date embedded in a
 * short label (e.g. "Dated:23-12-2026"). Ambiguous text is never guessed.
 */
function parseReportedDate(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const text = String(value).trim();
  const exact = parseExactDate(text);
  if (exact) return exact;

  const candidates =
    text.match(
      /\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\.?,?\s+\d{4}|[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}/g
    ) || [];
  for (const candidate of candidates) {
    const parsed = parseExactDate(candidate.trim());
    if (parsed) return parsed;
  }
  return null;
}

function parsePrice(value) {
  if (value === undefined || value === null || value === '') return null;
  const text = String(value).replace(/,/g, '');
  const match = text.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const number = Number(match[0]);
  return Number.isFinite(number) && number > 0 ? number : null;
}

async function resolveDistrict({ districtId, districtName, provinceId, provinceName }) {
  if (districtId) {
    const { rows } = await query(
      'SELECT d.id, d.province_id, d.name FROM districts d WHERE d.id = $1',
      [districtId]
    );
    return rows[0] || null;
  }
  if (!districtName) return null;
  const params = [districtName.trim()];
  let sql = 'SELECT d.id, d.province_id, d.name FROM districts d WHERE lower(d.name) = lower($1)';
  if (provinceId) {
    params.push(provinceId);
    sql += ' AND d.province_id = $2';
  }
  const { rows } = await query(`${sql} ORDER BY d.id LIMIT 2`, params);
  if (rows.length > 1) {
    // Ambiguous district name across provinces and no province filter.
    return null;
  }
  if (rows.length === 0 && provinceName) {
    const fallback = await query(
      `SELECT d.id, d.province_id, d.name
         FROM districts d JOIN provinces p ON p.id = d.province_id
        WHERE lower(d.name) = lower($1) AND lower(p.name) = lower($2) LIMIT 1`,
      [districtName.trim(), provinceName.trim()]
    );
    return fallback.rows[0] || null;
  }
  return rows[0] || null;
}

async function upsertMarket(client, { name, district, tehsilId, sourceId, externalRef }) {
  const { rows } = await client.query(
    `INSERT INTO mandi_markets (name, province_id, district_id, tehsil_id, source_id, external_ref)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (district_id, name) DO UPDATE
       SET tehsil_id = COALESCE(EXCLUDED.tehsil_id, mandi_markets.tehsil_id),
           external_ref = COALESCE(EXCLUDED.external_ref, mandi_markets.external_ref)
     RETURNING id, name`,
    [
      name.trim().slice(0, 160),
      district.province_id,
      district.id,
      tehsilId || null,
      sourceId,
      externalRef || null,
    ]
  );
  return rows[0];
}

async function storePrice(source, stats, record) {
  const cropSlug = slugify(record.cropName);
  if (!cropSlug) {
    stats.rejected += 1;
    return;
  }
  const district = await resolveDistrict({
    districtId: record.districtId,
    districtName: record.districtName,
    provinceId: record.provinceId,
    provinceName: record.provinceName,
  });
  if (!district) {
    stats.rejected += 1;
    stats.rejections.push(`Unresolved district for ${record.cropName} (${record.districtName || record.districtId || 'none'})`);
    return;
  }
  if (!record.marketName || !record.unit || !record.reportedOn) {
    stats.rejected += 1;
    stats.rejections.push(`Missing market/unit/date for ${record.cropName}`);
    return;
  }
  if (record.priceMin === null && record.priceMax === null && record.priceModal === null) {
    stats.rejected += 1;
    stats.rejections.push(`No valid price for ${record.cropName} at ${record.marketName}`);
    return;
  }
  if (record.priceMin !== null && record.priceMax !== null && record.priceMin > record.priceMax) {
    stats.rejected += 1;
    stats.rejections.push(`Min greater than max for ${record.cropName} at ${record.marketName}`);
    return;
  }

  const sourceUrl = record.sourceUrl && /^https?:\/\//.test(record.sourceUrl) ? record.sourceUrl : source.base_url;
  const dedupeKey = sha256(
    [
      cropSlug,
      record.marketName.trim().toLowerCase(),
      district.id,
      record.unit.trim().toLowerCase(),
      record.reportedOn,
      record.priceMin,
      record.priceMax,
      record.priceModal,
      source.id,
    ].join('|')
  );

  await withTransaction(async (client) => {
    const market = await upsertMarket(client, {
      name: record.marketName,
      district,
      tehsilId: record.tehsilId,
      sourceId: source.id,
      externalRef: record.externalRef,
    });

    const autoVerify = source.config?.autoVerify === true;
    const result = await client.query(
      `INSERT INTO mandi_prices
         (market_id, source_id, source_url, crop_name, crop_slug, quality, unit,
          price_min, price_max, price_modal, reported_on, verification_status,
          verified_at, last_verified_at, raw_record, dedupe_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       ON CONFLICT (dedupe_key) DO NOTHING`,
      [
        market.id,
        source.id,
        sourceUrl,
        record.cropName.trim(),
        cropSlug,
        record.quality || null,
        record.unit.trim(),
        record.priceMin,
        record.priceMax,
        record.priceModal,
        record.reportedOn,
        autoVerify ? 'verified' : 'pending',
        autoVerify ? new Date() : null,
        autoVerify ? new Date() : null,
        JSON.stringify(record.raw || {}),
        dedupeKey,
      ]
    );
    if (result.rowCount === 1) stats.inserted += 1;
    else stats.duplicates += 1;
  });
}

function newStats() {
  return { found: 0, inserted: 0, duplicates: 0, rejected: 0, rejections: [] };
}

async function collectJsonMandi(source, stats) {
  const mapping = source.config.mandiMapping;
  const endpoint = source.config.endpoint || source.base_url;
  const response = await fetchUrl(endpoint, { accept: 'application/json' });
  const payload = JSON.parse(response.body);
  const items = getPath(payload, mapping.itemsPath);
  if (!Array.isArray(items)) {
    throw new Error(`JSON mandi source "${source.key}" did not return a list at "${mapping.itemsPath}".`);
  }
  const fields = mapping.fields || {};
  const defaults = mapping.defaults || {};

  for (const raw of items) {
    stats.found += 1;
    const cropName = getPath(raw, fields.crop) || defaults.cropName;
    await storePrice(source, stats, {
      cropName: cropName ? String(cropName) : null,
      marketName: String(getPath(raw, fields.market) || defaults.marketName || ''),
      districtName: getPath(raw, fields.district) || defaults.districtName,
      districtId: defaults.districtId,
      provinceName: getPath(raw, fields.province) || defaults.provinceName,
      provinceId: defaults.provinceId,
      tehsilId: defaults.tehsilId,
      unit: String(getPath(raw, fields.unit) || defaults.unit || ''),
      priceMin: parsePrice(getPath(raw, fields.min)),
      priceMax: parsePrice(getPath(raw, fields.max)),
      priceModal: parsePrice(getPath(raw, fields.modal)),
      reportedOn: parseReportedDate(getPath(raw, fields.date) || defaults.reportedOn),
      sourceUrl: getPath(raw, fields.url) || source.base_url,
      quality: getPath(raw, fields.quality) || null,
      externalRef: getPath(raw, fields.id) || null,
      raw: { mapped: fields, values: raw },
    });
  }
}

async function collectHtmlTableMandi(source, stats) {
  const mapping = source.config.mandiMapping || {};
  const response = await fetchUrl(source.base_url);
  const $ = cheerio.load(response.body);
  const table = $(source.config.tableSelector).first();
  if (table.length === 0) throw new Error(`Table "${source.config.tableSelector}" not found on ${source.base_url}.`);

  const headers = table
    .find('thead tr')
    .last()
    .find('th,td')
    .map((_, cell) => $(cell).text().trim().toLowerCase())
    .get();
  const headerCells = headers.length
    ? headers
    : table.find('tr').first().find('th,td').map((_, cell) => $(cell).text().trim().toLowerCase()).get();

  const columns = mapping.columns || {};
  const indexByField = {};
  for (const [field, headerText] of Object.entries(columns)) {
    // A numeric mapping is an explicit zero-based column index, useful for
    // headerless layouts; text is matched against the header row.
    if (typeof headerText === 'number') {
      indexByField[field] = headerText;
      continue;
    }
    const wanted = String(headerText).toLowerCase();
    const index = headerCells.findIndex((header) => header === wanted || header.includes(wanted));
    if (index >= 0) indexByField[field] = index;
  }

  const pageDateText = source.config.dateSelector ? $(source.config.dateSelector).first().text() : '';
  const pageDate = parseReportedDate(pageDateText) || parseReportedDate(source.config.reportedOn);
  const defaults = mapping.defaults || {};
  const bodyRows = table.find('tbody tr').length ? table.find('tbody tr') : table.find('tr').slice(1);

  for (const row of bodyRows.toArray()) {
    const cells = $(row).find('td').map((__, cell) => $(cell).text().trim()).get();
    const value = (field) => (indexByField[field] !== undefined ? cells[indexByField[field]] : undefined);
    const min = parsePrice(value('min'));
    const max = parsePrice(value('max'));
    const modal = parsePrice(value('modal'));
    if (min === null && max === null && modal === null) continue; // group/heading rows
    stats.found += 1;
    try {
      await storePrice(source, stats, {
        cropName: value('crop') || defaults.cropName,
        marketName: value('market') || defaults.marketName || '',
        districtName: value('district') || defaults.districtName,
        districtId: defaults.districtId,
        provinceName: value('province') || defaults.provinceName,
        provinceId: defaults.provinceId,
        tehsilId: defaults.tehsilId,
        unit: value('unit') || defaults.unit || '',
        priceMin: min,
        priceMax: max,
        priceModal: modal,
        reportedOn: parseReportedDate(value('date')) || pageDate,
        sourceUrl: source.base_url,
        quality: value('quality') || null,
        raw: { row: cells, headers: headerCells, extraction: 'html_table' },
      });
    } catch (error) {
      stats.rejected += 1;
      stats.rejections.push(error.message);
    }
  }
}

/**
 * Parses flat "cell stream" reports where each commodity anchor is followed by
 * Graph, Min, Max, FQP (and Quantity) cells. Used by AMIS-style ASP.NET pages.
 * Pure function so it can be unit tested against saved HTML fixtures.
 */
function extractCellStreamRecords(html, source) {
  const $ = cheerio.load(html);
  const mapping = source.config.mandiMapping || {};
  const defaults = mapping.defaults || {};
  const offsets = source.config.priceOffsets || { min: 2, max: 3, modal: 4 };
  const anchorSelector = source.config.anchorSelector || "a[href*='searchType=0&commodityId=']";
  const cells = $('td').toArray();

  let reportedOn = null;
  for (const cell of cells) {
    const text = $(cell).text();
    if (/Dated\s*:/i.test(text)) {
      reportedOn = parseReportedDate(text);
      if (reportedOn) break;
    }
  }
  if (!reportedOn) reportedOn = parseReportedDate(source.config.reportedOn);

  const records = [];
  for (let i = 0; i < cells.length; i += 1) {
    const anchor = $(cells[i]).find(anchorSelector).first();
    if (!anchor.length) continue;
    // Guard against unrelated anchors: the next cell must be the Graph link.
    if ($(cells[i + 1]).text().trim().toLowerCase() !== 'graph') continue;
    const cropName = anchor.text().trim();
    const priceMin = parsePrice($(cells[i + offsets.min]).text());
    const priceMax = parsePrice($(cells[i + offsets.max]).text());
    const priceModal = parsePrice($(cells[i + offsets.modal]).text());
    if (priceMin === null && priceMax === null && priceModal === null) continue;
    records.push({
      cropName,
      marketName: defaults.marketName || '',
      districtId: defaults.districtId,
      provinceId: defaults.provinceId,
      tehsilId: defaults.tehsilId,
      unit: defaults.unit || '100 kg',
      priceMin,
      priceMax,
      priceModal,
      reportedOn,
      sourceUrl: source.base_url,
      quality: null,
      raw: { extraction: 'cell_stream' },
    });
  }
  return { records, reportedOn };
}

async function collectCellStreamMandi(source, stats) {
  const response = await fetchUrl(source.base_url);
  const { records, reportedOn } = extractCellStreamRecords(response.body, source);
  if (!reportedOn) {
    throw new Error('The page did not contain an explicit reporting date; nothing was stored.');
  }
  for (const record of records) {
    stats.found += 1;
    try {
      await storePrice(source, stats, record);
    } catch (error) {
      stats.rejected += 1;
      stats.rejections.push(error.message);
    }
  }
}

function extractTextPrices(text, crops) {
  const results = [];
  const source = String(text || '');
  for (const crop of crops) {
    const escaped = crop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(
      `${escaped}[^0-9]{0,80}?(\\d[\\d,]*(?:\\.\\d+)?)(?:\\s*(?:-|to|–)\\s*(\\d[\\d,]*(?:\\.\\d+)?))?\\s*(?:\\/|per\\s+)?\\s*(maund|kg|quintal|ton|bag|40\\s*kg|100\\s*kg)?`,
      'gi'
    );
    const match = pattern.exec(source);
    if (!match) continue;
    const min = parsePrice(match[1]);
    const max = parsePrice(match[2]);
    const unit = (match[3] || '').trim();
    if (!min) continue;
    results.push({
      cropName: crop,
      priceMin: max ? Math.min(min, max) : min,
      priceMax: max ? Math.max(min, max) : null,
      priceModal: null,
      unit,
    });
  }
  return results;
}

async function collectArticleMandi(source, stats) {
  const fixedMarket = source.config.fixedMarket;
  const crops = Array.isArray(source.config.crops) ? source.config.crops : [];
  if (!fixedMarket || !fixedMarket.name || (!fixedMarket.districtId && !fixedMarket.districtName)) {
    throw new Error(
      `Free-text mandi source "${source.key}" needs config.fixedMarket {name, districtId|districtName} and config.crops.`
    );
  }
  if (crops.length === 0) {
    throw new Error(`Free-text mandi source "${source.key}" needs config.crops.`);
  }

  const items = await collectSourceItems(source);
  for (const item of items) {
    const text = `${item.title || ''}. ${item.summary || ''}`;
    const explicitDateMatch = text.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\.?\s+\d{4})\b/);
    const reportedOn =
      parseReportedDate(explicitDateMatch && explicitDateMatch[1]) ||
      (source.config.useArticleDateAsReportDate === true && item.publishedAt
        ? parseReportedDate(item.publishedAt)
        : null);

    const extracted = extractTextPrices(text, crops);
    for (const price of extracted) {
      stats.found += 1;
      if (!price.unit) {
        stats.rejected += 1;
        stats.rejections.push(`No unit near ${price.cropName} price`);
        continue;
      }
      await storePrice(source, stats, {
        ...price,
        marketName: fixedMarket.name,
        districtId: fixedMarket.districtId,
        districtName: fixedMarket.districtName,
        tehsilId: fixedMarket.tehsilId,
        reportedOn,
        sourceUrl: item.url,
        raw: { extraction: 'article_text', excerpt: truncate(text, 1500), dateBasis: explicitDateMatch ? 'explicit_text' : 'article_published' },
      });
    }
  }
}

async function runMandiSource(source) {
  const stats = newStats();
  if (source.source_type === 'json_api' && source.config?.mandiMapping) {
    await collectJsonMandi(source, stats);
  } else if (source.source_type === 'html' && source.config?.htmlMode === 'cell_stream') {
    await collectCellStreamMandi(source, stats);
  } else if (source.source_type === 'html' && source.config?.tableSelector) {
    await collectHtmlTableMandi(source, stats);
  } else {
    await collectArticleMandi(source, stats);
  }
  stats.rejections = stats.rejections.slice(0, 20);
  return stats;
}

module.exports = { runMandiSource, parseReportedDate, parsePrice, extractCellStreamRecords };
