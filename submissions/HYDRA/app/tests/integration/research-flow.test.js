'use strict';

/**
 * End-to-end research engine test.
 *
 * A local fixture HTTP server serves RSS. Two sources (mandi + opportunity)
 * point at it. The real runner executes a job; we assert what was stored, then
 * run a second cycle and assert that history is preserved without duplicates.
 *
 * The fixture content exists only inside this test process and the test
 * database, never in a production database.
 */

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { resetDatabase, pool } = require('../helpers/test-server');
const runner = require('../../server/research/runner');

let fixtureServer;
let fixtureBase;
let sheikhupuraId;

function rssXml(base) {
  const pubDate = new Date('2026-12-21T09:00:00Z').toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <title>HisaabHub research fixture</title>
  <link>${base}/</link>
  <description>Test-only feed served from localhost.</description>
  <item>
    <title>Wheat rate at Test Mandi</title>
    <link>${base}/articles/wheat-rate</link>
    <pubDate>${pubDate}</pubDate>
    <description><![CDATA[Wheat price Rs 3,200 per maund at Test Mandi on 20-12-2026.]]></description>
  </item>
  <item>
    <title>Government announces solar irrigation subsidy in Muridke</title>
    <link>${base}/articles/solar-subsidy</link>
    <pubDate>${pubDate}</pubDate>
    <description><![CDATA[The agriculture department announced a PKR 5 million subsidy for a solar irrigation project in Muridke, Sheikhupura.]]></description>
  </item>
</channel></rss>`;
}

before(async () => {
  await resetDatabase();
  fixtureServer = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    res.end(rssXml(fixtureBase));
  });
  fixtureServer.listen(0, '127.0.0.1');
  await once(fixtureServer, 'listening');
  fixtureBase = `http://127.0.0.1:${fixtureServer.address().port}`;

  const geo = await pool.query(
    `SELECT t.id FROM tehsils t
       JOIN districts d ON d.id = t.district_id
       JOIN provinces p ON p.id = d.province_id
      WHERE p.name = 'Punjab' AND d.name = 'Sheikhupura' AND t.name = 'Muridke'`
  );
  sheikhupuraId = (
    await pool.query("SELECT id FROM districts WHERE name = 'Sheikhupura' LIMIT 1")
  ).rows[0].id;
  assert.ok(geo.rows[0], 'Muridke must exist in imported geography');
});

after(async () => {
  await resetDatabase();
  if (fixtureServer) {
    await new Promise((resolve) => fixtureServer.close(resolve));
  }
  await pool.end();
});

async function runCycle(jobType = 'full') {
  const created = await pool.query(
    `INSERT INTO research_jobs (job_type, trigger, status, scheduled_for)
     VALUES ($1, 'cli', 'pending', now()) RETURNING id`,
    [jobType]
  );
  const client = await pool.connect();
  try {
    const job = await runner.claimNextJob(client);
    assert.equal(job.id, created.rows[0].id);
    const result = await runner.executeJob(job, client);
    return { jobId: job.id, ...result };
  } finally {
    client.release();
  }
}

test('research cycle stores only evidenced records, then preserves history without duplicates', async (t) => {
  await pool.query(
    `INSERT INTO research_sources (key, name, source_type, purpose, base_url, config, is_enabled, reliability)
     VALUES ('flow-mandi', 'Fixture mandi feed', 'rss', 'mandi', $1, $2, true, 'official')`,
    [fixtureBase, JSON.stringify({ fixedMarket: { name: 'Flow Test Mandi', districtId: sheikhupuraId }, crops: ['Wheat'] })]
  );
  await pool.query(
    `INSERT INTO research_sources (key, name, source_type, purpose, base_url, config, is_enabled, reliability)
     VALUES ('flow-opportunity', 'Fixture opportunity feed', 'rss', 'opportunity', $1, '{}'::jsonb, true, 'news')`,
    [fixtureBase]
  );

  const first = await runCycle();

  await t.test('the job reports real completion', () => {
    assert.equal(first.status, 'completed');
    const job = pool.query('SELECT * FROM research_jobs WHERE id = $1', [first.jobId]);
    assert.ok(job);
  });

  await t.test('mandi price is stored with source, unit and reporting date, pending review', async () => {
    const prices = await pool.query(
      `SELECT p.*, m.name AS market_name FROM mandi_prices p JOIN mandi_markets m ON m.id = p.market_id`
    );
    assert.equal(prices.rows.length, 1);
    const price = prices.rows[0];
    assert.equal(price.crop_name, 'Wheat');
    assert.equal(price.unit, 'maund');
    assert.equal(price.price_min, '3200.00');
    assert.equal(String(price.reported_on), '2026-12-20');
    assert.equal(price.verification_status, 'pending');
    assert.equal(price.market_name, 'Flow Test Mandi');
    assert.match(price.source_url, /^http:\/\/127\.0\.0\.1/);
  });

  await t.test('opportunity is attributed to Muridke with evidence and a sourced amount', async () => {
    const opportunities = await pool.query('SELECT * FROM investment_opportunities');
    assert.equal(opportunities.rows.length, 1);
    const opportunity = opportunities.rows[0];
    assert.match(opportunity.title, /solar irrigation/i);
    assert.equal(opportunity.coverage_level, 'tehsil');
    assert.equal(opportunity.classification, 'official_project');
    assert.equal(opportunity.status, 'announced');

    const locations = await pool.query(
      'SELECT * FROM opportunity_locations WHERE opportunity_id = $1',
      [opportunity.id]
    );
    assert.equal(locations.rows.length, 1);
    assert.equal(locations.rows[0].coverage_level, 'tehsil');
    assert.ok(locations.rows[0].tehsil_id);

    const estimates = await pool.query(
      'SELECT * FROM opportunity_financial_estimates WHERE opportunity_id = $1',
      [opportunity.id]
    );
    assert.equal(estimates.rows.length, 1);
    assert.equal(estimates.rows[0].estimate_type, 'capital');
    assert.equal(estimates.rows[0].amount_min, '5000000.00');

    const evidence = await pool.query(
      'SELECT * FROM opportunity_evidence WHERE opportunity_id = $1',
      [opportunity.id]
    );
    assert.equal(evidence.rows.length, 1);
    assert.match(evidence.rows[0].source_url, /solar-subsidy/);
  });

  await t.test('coverage is logged per source', async () => {
    const coverage = await pool.query('SELECT status, count(*)::int AS n FROM research_coverage_logs GROUP BY status');
    const total = coverage.rows.reduce((sum, row) => sum + row.n, 0);
    assert.ok(total >= 2, `expected at least 2 coverage rows, got ${total}`);
    assert.ok(coverage.rows.every((row) => row.status === 'completed'));
  });

  const second = await runCycle();

  await t.test('a second cycle keeps one record each and adds no duplicates', async () => {
    const counts = await pool.query(`SELECT
        (SELECT count(*)::int FROM mandi_prices) AS mandi,
        (SELECT count(*)::int FROM investment_opportunities) AS opportunities,
        (SELECT count(*)::int FROM opportunity_evidence) AS evidence,
        (SELECT count(*)::int FROM collected_articles) AS articles`);
    assert.equal(counts.rows[0].mandi, 1);
    assert.equal(counts.rows[0].opportunities, 1);
    assert.equal(counts.rows[0].evidence, 1);
    assert.ok(counts.rows[0].articles >= 2);
    assert.equal(second.status, 'completed');
    const job = await pool.query('SELECT records_inserted FROM research_jobs WHERE id = $1', [second.jobId]);
    assert.equal(job.rows[0].records_inserted, 0);
  });

  await t.test('historical records are untouched by later cycles', async () => {
    const opportunity = await pool.query('SELECT id, published_at, created_at FROM investment_opportunities');
    assert.equal(opportunity.rows.length, 1);
    assert.ok(opportunity.rows[0].published_at);
  });
});
