'use strict';

/**
 * Agricultural investment opportunity research.
 *
 * Every opportunity is derived from a collected article with a real URL and a
 * verified publication date. No opportunity, location, amount or source is
 * ever synthesized.
 */

const cheerio = require('cheerio');
const config = require('../config');
const { query, withTransaction } = require('../db/pool');
const { fetchUrl } = require('./source-fetcher');
const { collectSourceItems, searchWeb } = require('./collectors');
const { sha256, truncate } = require('./extractors/text');
const { buildLocationIndex, matchLocations, mentionsNational } = require('./extractors/locations');
const { classifyOpportunity } = require('./extractors/classify');
const { extractFinancialEstimates } = require('./extractors/financial');

// Domain vocabulary (configuration, not business data). Terms are matched as
// word prefixes, so "subsid" covers subsidy/subsidies and "agricultur" covers
// agriculture/agricultural.
const AGRI_TERMS = [
  'agricultur', 'farmer', 'farming', 'farm', 'crop', 'wheat', 'rice', 'maize',
  'sugarcane', 'cotton', 'livestock', 'dairy', 'poultry', 'orchard', 'greenhouse',
  'irrigation', 'mandi', 'fertilizer', 'pesticide', 'seed', 'tractor', 'harvester',
  'thresher', 'cold storage', 'flour mill', 'rice mill', 'food processing', 'cattle',
  'buffalo', 'goat', 'sheep', 'fisher', 'horticultur', 'vegetable', 'fruit', 'harvest',
  'cultivat', 'agri', 'milk', 'silage', 'veterinar', 'silo', 'granary', 'warehous',
];

const INVESTMENT_TERMS = [
  'invest', 'investor', 'subsid', 'scheme', 'loan', 'credit', 'financ', 'grant',
  'project', 'tender', 'procurement', 'joint venture', 'partnership', 'business',
  'enterprise', 'startup', 'plant', 'mill', 'factory', 'processing', 'cold storage',
  'warehous', 'machinery', 'equipment', 'dealer', 'franchise', 'expansion', 'export',
  'market access', 'profit', 'opportunit', 'allocat', 'fund', 'package', 'facilit',
  'install', 'set up', 'setup', 'establish', 'launch', 'approved', 'pc-i', 'psdp',
  'development', 'economic zone', 'incubator', 'training', 'capacity building',
  'announc', 'rental', 'hire', 'for sale', 'sale', 'offer',
];

const REJECT_TERMS = [
  'killed', 'terror', 'blast', 'accident', 'murder', 'court', 'verdict', 'hearing',
  'weather', 'rainfall', 'snowfall', 'temperature', 'smog', 'cricket', 'football',
  'election', 'rally', 'protest', 'patient', 'dengue', 'bitcoin', 'kidnap', 'arrest',
  'police', 'cybercrime', 'population', 'turtle',
];

function countTermHits(text, terms) {
  const haystack = String(text || '').toLowerCase();
  let hits = 0;
  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(^|[^a-z])${escaped}[a-z]*([^a-z]|$)`, 'i');
    if (pattern.test(haystack)) hits += 1;
  }
  return hits;
}

/**
 * Strict gate for opportunity research: an item needs both agricultural and
 * economic/investment signals. General news is rejected even when it mentions
 * a crop or a place in passing.
 */
function assessOpportunityRelevance(text) {
  const agri = countTermHits(text, AGRI_TERMS);
  const investment = countTermHits(text, INVESTMENT_TERMS);
  const reject = countTermHits(text, REJECT_TERMS);
  const accepted = (agri >= 1 && investment >= 2) || (agri >= 2 && investment >= 1);
  const dominatedByUnrelatedNews = reject >= 2 && !(agri >= 3 && investment >= 3);
  return {
    accepted: accepted && !dominatedByUnrelatedNews,
    agri,
    investment,
    reject,
    reason: !accepted
      ? 'insufficient agricultural investment signals'
      : dominatedByUnrelatedNews
        ? 'unrelated news dominates the item'
        : 'accepted',
  };
}

function newStats() {
  return {
    found: 0,
    inserted: 0,
    updated: 0,
    duplicates: 0,
    rejected: 0,
    searches: 0,
    dateLookups: 0,
    rejections: [],
    queries: [],
  };
}

async function loadGeoIndex() {
  const [provinces, districts, tehsils] = await Promise.all([
    query('SELECT id, name FROM provinces ORDER BY id'),
    query('SELECT id, province_id, name FROM districts ORDER BY id'),
    query('SELECT id, district_id, name FROM tehsils ORDER BY id'),
  ]);
  return buildLocationIndex({
    provinces: provinces.rows,
    districts: districts.rows,
    tehsils: tehsils.rows,
  });
}

async function loadCategories() {
  const { rows } = await query('SELECT id, slug, name, group_name FROM opportunity_categories ORDER BY id');
  return rows;
}

function guessCategoryId(text, categories) {
  const haystack = text.toLowerCase();
  let best = null;
  for (const category of categories) {
    for (const word of category.name.toLowerCase().split(/[^a-z]+/)) {
      if (word.length > 3 && haystack.includes(word)) {
        if (!best || word.length > best.wordLength) {
          best = { id: category.id, wordLength: word.length };
        }
      }
    }
  }
  return best ? best.id : null;
}

function deepestLocationKey(matches) {
  for (const match of matches) {
    if (match.level === 'tehsil') return match.tehsilId;
  }
  for (const match of matches) {
    if (match.level === 'district') return match.districtId;
  }
  return matches[0]?.provinceId || 0;
}

function coverageLevel(matches) {
  if (matches.some((m) => m.level === 'tehsil')) return 'tehsil';
  if (matches.some((m) => m.level === 'district')) return 'district';
  if (matches.some((m) => m.level === 'province')) return 'province';
  return 'national';
}

/** Extracts a verified publication date from a result page's metadata. */
async function fetchPublishedDate(url) {
  try {
    const response = await fetchUrl(url, { retries: 0, timeoutMs: 15000 });
    const $ = cheerio.load(response.body);
    const candidates = [
      $('meta[property="article:published_time"]').attr('content'),
      $('meta[name="pubdate"]').attr('content'),
      $('meta[name="publish-date"]').attr('content'),
      $('meta[name="date"]').attr('content'),
      $('meta[itemprop="datePublished"]').attr('content'),
      $('time[datetime]').first().attr('datetime'),
    ];
    for (const script of $('script[type="application/ld+json"]').toArray()) {
      try {
        const parsed = JSON.parse($(script).text());
        const nodes = Array.isArray(parsed) ? parsed : [parsed];
        for (const node of nodes) {
          if (node && node.datePublished) candidates.push(node.datePublished);
        }
      } catch {
        // Ignore malformed JSON-LD.
      }
    }
    for (const candidate of candidates) {
      if (!candidate) continue;
      const date = new Date(candidate);
      if (!Number.isNaN(date.getTime()) && date.getTime() <= Date.now() + 86400000) {
        return date.toISOString();
      }
    }
  } catch {
    // Unreachable page: the item simply stays undated.
  }
  return null;
}

async function findExistingOpportunity({ sourceUrl, title, locationKey, publishedAt }) {
  const byUrl = await query(
    'SELECT id FROM investment_opportunities WHERE source_url = $1 LIMIT 1',
    [sourceUrl]
  );
  if (byUrl.rows.length > 0) return byUrl.rows[0].id;

  const byTitle = await query(
    `SELECT o.id
       FROM investment_opportunities o
      WHERE lower(regexp_replace(o.title, '[^a-zA-Z0-9]+', ' ', 'g'))
            = lower(regexp_replace($1, '[^a-zA-Z0-9]+', ' ', 'g'))
        AND ($2::timestamptz IS NULL
             OR o.published_at BETWEEN $2::timestamptz - interval '14 days'
                                   AND $2::timestamptz + interval '14 days')
        AND EXISTS (
              SELECT 1 FROM opportunity_locations l
               WHERE l.opportunity_id = o.id
                 AND COALESCE(l.tehsil_id, l.district_id, l.province_id, 0) = $3
            )
      LIMIT 1`,
    [title, publishedAt, locationKey]
  );
  return byTitle.rows[0]?.id || null;
}

async function insertEvidence(client, opportunityId, { sourceId, sourceUrl, title, publishedAt, excerpt, contentHash }) {
  const run = client ? client.query.bind(client) : query;
  await run(
    `INSERT INTO opportunity_evidence
       (opportunity_id, source_id, source_url, title, published_at, evidence_type, excerpt, content_hash)
     VALUES ($1,$2,$3,$4,$5,'article',$6,$7)
     ON CONFLICT DO NOTHING`,
    [opportunityId, sourceId, sourceUrl, title, publishedAt, truncate(excerpt, 2000), contentHash]
  );
}

async function processItem({ item, source, jobId, geoIndex, categories, stats }) {
  stats.found += 1;

  if (!item.url) {
    stats.rejected += 1;
    return;
  }

  let publishedAt = item.publishedAt;
  if (!publishedAt && stats.dateLookups < 15) {
    stats.dateLookups += 1;
    publishedAt = await fetchPublishedDate(item.url);
  }

  const text = `${item.title || ''}. ${item.summary || ''}`.trim();
  const contentHash = sha256(`${item.title || ''}|${item.summary || ''}`);
  const excerpt = truncate(text, 2000);

  const insertArticle = await query(
    `INSERT INTO collected_articles
       (source_id, job_id, url, canonical_url, title, published_at, content_hash, raw_excerpt, status)
     VALUES ($1,$2,$3,$3,$4,$5,$6,$7,'fetched')
     ON CONFLICT (canonical_url, content_hash) DO NOTHING
     RETURNING id`,
    [source.id, jobId, item.url, item.title || null, publishedAt, contentHash, excerpt]
  );

  if (insertArticle.rows.length === 0) {
    stats.duplicates += 1;
    return;
  }
  const articleId = insertArticle.rows[0].id;

  async function reject(reason) {
    stats.rejected += 1;
    stats.rejections.push(reason);
    await query("UPDATE collected_articles SET status = 'rejected', error = $2 WHERE id = $1", [
      articleId,
      reason.slice(0, 500),
    ]);
  }

  if (!publishedAt) {
    await reject('No verified publication date');
    return;
  }
  const relevance = assessOpportunityRelevance(text);
  if (!relevance.accepted) {
    await reject(`Not an agricultural investment opportunity: ${relevance.reason}`);
    return;
  }

  const locationResult = matchLocations(text, geoIndex);
  let locationMatches = locationResult.matches;
  if (locationMatches.length === 0 && mentionsNational(text)) {
    locationMatches = [
      { level: 'national', provinceId: null, districtId: null, tehsilId: null, matchedName: 'Pakistan' },
    ];
  }
  if (locationMatches.length === 0) {
    await reject('No Pakistan location could be attributed');
    return;
  }

  const classification = classifyOpportunity({
    title: item.title,
    text,
    publishedAt,
    sourceReliability: source.reliability,
  });
  const level = coverageLevel(locationMatches);
  const locationKey = deepestLocationKey(locationMatches);
  const existingId = await findExistingOpportunity({
    sourceUrl: item.url,
    title: item.title || 'Untitled',
    locationKey,
    publishedAt,
  });

  if (existingId) {
    await insertEvidence(null, existingId, {
      sourceId: source.id,
      sourceUrl: item.url,
      title: item.title,
      publishedAt,
      excerpt,
      contentHash,
    });
    stats.updated += 1;
    await query("UPDATE collected_articles SET status = 'duplicate' WHERE id = $1", [articleId]);
    return;
  }

  const opportunityId = await withTransaction(async (client) => {
    const inserted = await client.query(
      `INSERT INTO investment_opportunities
         (title, summary, category_id, classification, coverage_level, status,
          source_id, source_url, published_at, confidence, raw_excerpt, dedupe_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (dedupe_hash) DO NOTHING
       RETURNING id`,
      [
        truncate(item.title || 'Untitled opportunity', 300),
        truncate(item.summary || '', 2000) || null,
        guessCategoryId(text, categories),
        classification.classification,
        level,
        classification.status,
        source.id,
        item.url,
        publishedAt,
        classification.confidence,
        excerpt,
        sha256(item.url),
      ]
    );
    if (inserted.rows.length === 0) return null;
    const id = inserted.rows[0].id;

    for (const match of locationMatches) {
      await client.query(
        `INSERT INTO opportunity_locations
           (opportunity_id, province_id, district_id, tehsil_id, coverage_level, evidence_text)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT DO NOTHING`,
        [
          id,
          match.provinceId,
          match.districtId,
          match.tehsilId,
          match.level,
          truncate(`Matched "${match.matchedName}" in source text`, 300),
        ]
      );
    }

    const evidence = await client.query(
      `INSERT INTO opportunity_evidence
         (opportunity_id, source_id, source_url, title, published_at, evidence_type, excerpt, content_hash)
       VALUES ($1,$2,$3,$4,$5,'article',$6,$7)
       RETURNING id`,
      [id, source.id, item.url, item.title, publishedAt, excerpt, contentHash]
    );

    for (const estimate of extractFinancialEstimates(text)) {
      await client.query(
        `INSERT INTO opportunity_financial_estimates
           (opportunity_id, estimate_type, amount_min, amount_max, currency, basis, source_evidence_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          id,
          estimate.estimateType,
          String(estimate.amountMin),
          estimate.amountMax === undefined ? null : String(estimate.amountMax),
          estimate.currency,
          estimate.basis,
          evidence.rows[0].id,
        ]
      );
    }
    return id;
  });

  if (opportunityId) {
    stats.inserted += 1;
    await query("UPDATE collected_articles SET status = 'extracted' WHERE id = $1", [articleId]);
  } else {
    stats.duplicates += 1;
    await query("UPDATE collected_articles SET status = 'duplicate' WHERE id = $1", [articleId]);
  }
}

async function runOpportunitySource({ source, jobId, geoIndex, categories }) {
  const stats = newStats();
  const items = await collectSourceItems(source);
  for (const item of items) {
    try {
      await processItem({ item, source, jobId, geoIndex, categories, stats });
    } catch (error) {
      stats.rejected += 1;
      stats.rejections.push(error.message);
    }
  }
  stats.rejections = stats.rejections.slice(0, 20);
  return stats;
}

/**
 * Runs bounded search-provider queries against the least recently covered
 * tehsils. Coverage is logged per query, including zero-result queries.
 */
async function runSearchResearch({ source, jobId, geoIndex, categories, maxQueries }) {
  const stats = newStats();
  const limit = Math.min(Math.max(Number(maxQueries) || 10, 1), 50);

  const groups = [...new Set(categories.map((category) => category.group_name))];
  const targets = await query(
    `SELECT t.id AS tehsil_id, t.name AS tehsil_name,
            d.id AS district_id, d.name AS district_name,
            p.id AS province_id, p.name AS province_name,
            MAX(cl.created_at) AS last_covered
       FROM tehsils t
       JOIN districts d ON d.id = t.district_id
       JOIN provinces p ON p.id = d.province_id
       LEFT JOIN research_coverage_logs cl ON cl.tehsil_id = t.id
      GROUP BY t.id, t.name, d.id, d.name, p.id, p.name
      ORDER BY MAX(cl.created_at) NULLS FIRST, t.id
      LIMIT $1`,
    [limit]
  );

  let index = 0;
  for (const target of targets.rows) {
    const group = groups.length ? groups[index % groups.length] : 'agriculture';
    index += 1;
    const searchQuery = `${group} ${target.tehsil_name} ${target.district_name} Pakistan`;

    const searchLog = await query(
      `INSERT INTO search_queries (job_id, source_id, query, provider, status)
       VALUES ($1,$2,$3,$4,'pending') RETURNING id`,
      [jobId, source.id, searchQuery, config.research.searchProvider || null]
    );
    const searchId = searchLog.rows[0].id;

    let status = 'completed';
    let note = null;
    let found = 0;
    try {
      const results = await searchWeb({ source, query: searchQuery, count: 10 });
      found = results.length;
      stats.searches += 1;
      for (const item of results) {
        await processItem({ item, source, jobId, geoIndex, categories, stats });
      }
      await query(
        "UPDATE search_queries SET status='executed', result_count=$2, executed_at=now() WHERE id=$1",
        [searchId, found]
      );
    } catch (error) {
      status = 'source_unavailable';
      note = error.message;
      await query("UPDATE search_queries SET status='failed', error=$2, executed_at=now() WHERE id=$1", [
        searchId,
        truncate(error.message, 500),
      ]);
    }

    await query(
      `INSERT INTO research_coverage_logs
         (job_id, source_id, province_id, district_id, tehsil_id, query, records_found,
          status, notes, started_at, finished_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,now(),now())`,
      [
        jobId,
        source.id,
        target.province_id,
        target.district_id,
        target.tehsil_id,
        searchQuery,
        found,
        status,
        note ? truncate(note, 500) : null,
      ]
    );

    stats.queries.push({
      tehsilId: target.tehsil_id,
      query: searchQuery,
      status,
      found,
    });
  }

  stats.rejections = stats.rejections.slice(0, 20);

  const failedQueries = stats.queries.filter((entry) => entry.status !== 'completed').length;
  if (stats.queries.length > 0 && failedQueries === stats.queries.length) {
    throw new Error('All search queries failed. Check the search provider configuration and source availability.');
  }

  return stats;
}

module.exports = {
  runOpportunitySource,
  runSearchResearch,
  loadGeoIndex,
  loadCategories,
  fetchPublishedDate,
  assessOpportunityRelevance,
};
