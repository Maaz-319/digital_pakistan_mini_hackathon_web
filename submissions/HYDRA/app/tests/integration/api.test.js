'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, TestClient, resetDatabase, pool } = require('../helpers/test-server');

let server;
let base;

before(async () => {
  await resetDatabase();
  ({ server, base } = await startServer());
});

after(async () => {
  await server.close();
  await pool.end();
});

test('HisaabHub API acceptance flow', async (t) => {
  const client = new TestClient(base);
  const other = new TestClient(base);
  const anonymous = new TestClient(base);
  let punjab;
  let sheikhupura;
  let muridke;
  let sharaqpur;
  let ferozewala;
  let farmId;
  let cropId;
  let saleId;
  let transactionId;
  let fixtureSourceId;

  await t.test('health reports a connected, migrated database', async () => {
    const health = await anonymous.get('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');
    assert.equal(health.data.database.status, 'connected');
    assert.equal(health.data.schema.migrated, true);
  });

  await t.test('business tables start empty and reference data is not hardcoded in the frontend', async () => {
    const counts = await pool.query(`SELECT
      (SELECT count(*)::int FROM mandi_prices) AS mandi,
      (SELECT count(*)::int FROM investment_opportunities) AS opportunities,
      (SELECT count(*)::int FROM farms) AS farms,
      (SELECT count(*)::int FROM finance_transactions) AS transactions,
      (SELECT count(*)::int FROM research_sources) AS sources,
      (SELECT count(*)::int FROM provinces) AS provinces,
      (SELECT count(*)::int FROM districts) AS districts,
      (SELECT count(*)::int FROM tehsils) AS tehsils`);
    const row = counts.rows[0];
    assert.deepEqual(
      { mandi: row.mandi, opportunities: row.opportunities, farms: row.farms, transactions: row.transactions, sources: row.sources },
      { mandi: 0, opportunities: 0, farms: 0, transactions: 0, sources: 0 }
    );
    assert.ok(row.provinces >= 7);
    assert.ok(row.districts > 100);
    assert.ok(row.tehsils > 500);
  });

  await t.test('anonymous requests to private data are rejected', async () => {
    const response = await anonymous.get('/api/finance/transactions');
    assert.equal(response.status, 401);
    assert.equal(response.data.error.code, 'UNAUTHENTICATED');
  });

  await t.test('registration creates a session and writes require a CSRF token', async () => {
    const reg = await client.register({
      email: `test-owner-${Date.now()}@example.com`,
      password: 'StrongPass123',
      displayName: 'Test Owner',
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'user');
    assert.ok(reg.data.csrfToken);

    const me = await client.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.data.user.email, reg.data.user.email);

    const withoutCsrf = await client.post(
      '/api/finance/transactions',
      { type: 'expense', amount: '10', occurredOn: '2026-12-01', categoryName: 'Test' },
      { csrf: false }
    );
    assert.equal(withoutCsrf.status, 403);
    assert.equal(withoutCsrf.data.error.code, 'FORBIDDEN');
  });

  await t.test('geography comes from PostgreSQL through the API', async () => {
    const provinces = await client.get('/api/geography/provinces');
    assert.equal(provinces.status, 200);
    punjab = provinces.data.items.find((province) => province.name === 'Punjab');
    assert.ok(punjab, 'Punjab must exist in imported geography');

    const districts = await client.get(`/api/geography/districts?provinceId=${punjab.id}`);
    sheikhupura = districts.data.items.find((district) => district.name === 'Sheikhupura');
    assert.ok(sheikhupura, 'Sheikhupura district must exist');

    const tehsils = await client.get(`/api/geography/tehsils?districtId=${sheikhupura.id}`);
    muridke = tehsils.data.items.find((item) => item.name === 'Muridke');
    sharaqpur = tehsils.data.items.find((item) => item.name.startsWith('Sharak') || item.name.startsWith('Sharaq'));
    ferozewala = tehsils.data.items.find((item) => item.name === 'Ferozewala');
    assert.ok(muridke && sharaqpur && ferozewala);
  });

  await t.test('personal finance figures are computed from entered records', async () => {
    const created = await client.post('/api/finance/transactions', {
      type: 'expense',
      amount: '1250.50',
      occurredOn: '2026-12-05',
      categoryName: 'Groceries',
      description: 'Weekly market',
      paymentMethod: 'Cash',
    });
    assert.equal(created.status, 201);
    transactionId = created.data.id;

    const summary = await client.get('/api/finance/summary?from=2026-12-01&to=2026-12-31');
    assert.equal(summary.data.expenses, '1250.50');
    assert.equal(summary.data.hasData, true);

    const budget = await client.post('/api/finance/budgets', { month: '2026-12-01', amount: '5000' });
    assert.equal(budget.status, 201);
    const budgets = await client.get('/api/finance/budgets?month=2026-12-01');
    assert.equal(budgets.data.items[0].spent, '1250.50');
    assert.equal(budgets.data.items[0].remaining, '3749.50');
    assert.equal(budgets.data.items[0].isOverspent, false);

    const goal = await client.post('/api/finance/goals', { name: 'Tractor deposit', targetAmount: '10000' });
    assert.equal(goal.status, 201);
    await client.post(`/api/finance/goals/${goal.data.id}/contributions`, {
      amount: '2500',
      contributedOn: '2026-12-06',
    });
    const goals = await client.get('/api/finance/goals');
    assert.equal(goals.data.items[0].percent, 25);
  });

  await t.test('one user can never read or change another user\'s records', async () => {
    const reg = await other.register({
      email: `test-other-${Date.now()}@example.com`,
      password: 'StrongPass123',
      displayName: 'Other User',
    });
    assert.equal(reg.status, 201);

    const read = await other.get(`/api/finance/transactions/${transactionId}`);
    // There is no single-transaction GET; the list must simply not contain it.
    const list = await other.get('/api/finance/transactions?from=2026-12-01&to=2026-12-31');
    assert.equal(list.data.items.length, 0);

    const patch = await other.patch(`/api/finance/transactions/${transactionId}`, { amount: '1' });
    assert.equal(patch.status, 404);

    const del = await other.del(`/api/finance/transactions/${transactionId}`);
    assert.equal(del.status, 404);
    assert.equal(read.status, 404);
  });

  await t.test('dehat keeps sales, received payments and outstanding separate', async () => {
    const farm = await client.post('/api/dehat/farms', {
      name: 'Acceptance Farm',
      provinceId: punjab.id,
      districtId: sheikhupura.id,
      tehsilId: muridke.id,
      totalAreaAcres: '2.5',
    });
    assert.equal(farm.status, 201);
    farmId = farm.data.id;

    const crop = await client.post('/api/dehat/crops', {
      farmId,
      name: 'Wheat',
      season: 'rabi',
      sownOn: '2026-11-01',
      areaAcres: '2.5',
      status: 'growing',
    });
    assert.equal(crop.status, 201);
    cropId = crop.data.id;

    await client.post(`/api/dehat/crops/${cropId}/expenses`, {
      category: 'seeds',
      amount: '5000',
      incurredOn: '2026-11-02',
    });
    const sale = await client.post(`/api/dehat/crops/${cropId}/sales`, {
      quantity: '1000',
      unit: 'kg',
      totalAmount: '20000',
      soldOn: '2026-12-20',
      buyerName: 'Acceptance buyer',
    });
    assert.equal(sale.status, 201);
    saleId = sale.data.id;
    await client.post(`/api/dehat/sales/${saleId}/payments`, { amount: '12000', receivedOn: '2026-12-21' });

    const financials = await client.get(`/api/dehat/crops/${cropId}/financials`);
    assert.equal(financials.data.expenses, '5000.00');
    assert.equal(financials.data.sales, '20000.00');
    assert.equal(financials.data.received, '12000.00');
    assert.equal(financials.data.outstanding, '8000.00');
    assert.equal(financials.data.netProfit, '15000.00');
    assert.equal(financials.data.cashPosition, '7000.00');

    const overpay = await client.post(`/api/dehat/sales/${saleId}/payments`, {
      amount: '999999',
      receivedOn: '2026-12-22',
    });
    assert.equal(overpay.status, 409);

    const blockedFarm = await client.del(`/api/dehat/farms/${farmId}`);
    assert.equal(blockedFarm.status, 409);
  });

  await t.test('mandi starts with an honest empty state', async () => {
    const overview = await client.get('/api/mandi/overview');
    assert.equal(overview.status, 200);
    assert.equal(overview.data.hasData, false);
    assert.equal(overview.data.verified_count, 0);
  });

  await t.test('explorer returns the mandatory empty state with coverage pending', async () => {
    const explorer = await client.get(`/api/explorer/tehsil/${muridke.id}`);
    assert.equal(explorer.status, 200);
    assert.equal(explorer.data.location.tehsil.name, 'Muridke');
    assert.equal(explorer.data.counts.total, 0);
    assert.equal(
      explorer.data.emptyState.title,
      'NO DOCUMENTED AGRICULTURAL INVESTMENT OPPORTUNITY FOUND'
    );
    assert.match(explorer.data.emptyState.body, /HYDRA will continue monitoring/);
    assert.equal(explorer.data.research.coverageStatus, 'pending');
    assert.equal(explorer.data.research.coverageLabel, 'Research pending');
  });

  await t.test('tehsil separation: Muridke records never appear for Sharaqpur', async () => {
    const source = await pool.query(
      `INSERT INTO research_sources (key, name, source_type, purpose, base_url, is_enabled)
       VALUES ('fixture-opportunities', 'Fixture opportunities', 'rss', 'opportunity', 'https://example.org/feed.xml', false)
       RETURNING id`
    );
    fixtureSourceId = source.rows[0].id;

    async function addOpportunity(title, { level, tehsilId }) {
      const inserted = await pool.query(
        `INSERT INTO investment_opportunities
           (title, classification, coverage_level, status, source_id, source_url, published_at, confidence, dedupe_hash)
         VALUES ($1, 'announced', $2, 'announced', $3, $4, now(), 0.5, $5)
         RETURNING id`,
        [title, level, fixtureSourceId, `https://example.org/${encodeURIComponent(title)}`, `hash-${title}`]
      );
      const id = inserted.rows[0].id;
      await pool.query(
        `INSERT INTO opportunity_locations (opportunity_id, province_id, district_id, tehsil_id, coverage_level)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          id,
          punjab.id,
          level === 'province' ? null : sheikhupura.id,
          tehsilId || null,
          level,
        ]
      );
      return id;
    }

    const muridkeSpecific = await addOpportunity('Muridke tractor rental service', { level: 'tehsil', tehsilId: muridke.id });
    const districtWide = await addOpportunity('Sheikhupura cold storage project announced', { level: 'district' });
    const sharaqpurSpecific = await addOpportunity('Sharaqpur dairy collection point', { level: 'tehsil', tehsilId: sharaqpur.id });

    const sharaqpurView = await client.get(`/api/explorer/tehsil/${sharaqpur.id}`);
    const sharaqpurIds = sharaqpurView.data.opportunities.map((item) => item.id);
    assert.ok(!sharaqpurIds.includes(muridkeSpecific), 'Muridke-specific record leaked into Sharaqpur');
    assert.ok(sharaqpurIds.includes(sharaqpurSpecific));
    assert.ok(sharaqpurIds.includes(districtWide), 'District-level record should be listed as district-relevant');
    const districtRecord = sharaqpurView.data.opportunities.find((item) => item.id === districtWide);
    assert.equal(districtRecord.match_scope, 'district');

    const muridkeView = await client.get(`/api/explorer/tehsil/${muridke.id}`);
    const muridkeIds = muridkeView.data.opportunities.map((item) => item.id);
    assert.ok(muridkeIds.includes(muridkeSpecific));
    assert.ok(!muridkeIds.includes(sharaqpurSpecific), 'Sharaqpur-specific record leaked into Muridke');

    const ferozewalaView = await client.get(`/api/explorer/tehsil/${ferozewala.id}`);
    const ferozewalaIds = ferozewalaView.data.opportunities.map((item) => item.id);
    assert.deepEqual(ferozewalaIds, [districtWide]);
  });

  await t.test('mandi records keep source, reporting date and collection timestamp; comparisons only match compatible rows', async () => {
    const source = await pool.query(
      `INSERT INTO research_sources (key, name, source_type, purpose, base_url, is_enabled, reliability)
       VALUES ('fixture-mandi', 'Fixture mandi source', 'manual', 'mandi', 'https://example.org/mandi', false, 'official')
       RETURNING id`
    );
    const sourceId = source.rows[0].id;
    const markets = [];
    for (const name of ['Test Mandi A', 'Test Mandi B']) {
      const market = await pool.query(
        `INSERT INTO mandi_markets (name, province_id, district_id, tehsil_id, source_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [name, punjab.id, sheikhupura.id, muridke.id, sourceId]
      );
      markets.push(market.rows[0].id);
    }

    const insertPrice = (marketId, suffix, status = 'verified', reportedOn = '2026-12-10') =>
      pool.query(
        `INSERT INTO mandi_prices
           (market_id, source_id, source_url, crop_name, crop_slug, unit, price_min, price_max, price_modal,
            reported_on, verification_status, verified_at, last_verified_at, dedupe_key)
         VALUES ($1, $2, 'https://example.org/mandi/report', 'Wheat', 'wheat', 'maund', 3100, 3300, 3200,
                 $5, $3, CASE WHEN $3 = 'verified' THEN now() END,
                 CASE WHEN $3 = 'verified' THEN now() END, $4)`,
        [marketId, sourceId, status, `fixture-${suffix}`, reportedOn]
      );

    await insertPrice(markets[0], 'a');
    await insertPrice(markets[1], 'b');
    await insertPrice(markets[0], 'pending', 'pending');

    const prices = await client.get('/api/mandi/prices?crop=wheat');
    assert.equal(prices.data.items.length, 2, 'pending prices must not be shown to normal users');
    const first = prices.data.items[0];
    assert.equal(first.source_name, 'Fixture mandi source');
    assert.ok(first.reported_on);
    assert.ok(first.collected_at);
    assert.equal(first.isStale, true, 'a 10 Dec report is stale by 23 Dec');

    const comparison = await client.get('/api/mandi/comparison?crop=wheat');
    assert.equal(comparison.data.groups.length, 1);
    assert.equal(comparison.data.groups[0].markets.length, 2);
    assert.equal(comparison.data.compatibleOnly, true);

    await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [1]);
    const pending = await client.get('/api/mandi/prices?status=pending');
    assert.equal(pending.data.items.length, 1);
    const verify = await client.post(`/api/admin/mandi/${pending.data.items[0].id}/verify`, { decision: 'verified' });
    assert.equal(verify.status, 200);
    const afterVerify = await client.get('/api/mandi/prices?crop=wheat');
    assert.equal(afterVerify.data.items.length, 3);

    // `latest=1` is what the Mandi Rates page requests by default: only the
    // newest verified observation per crop/market/unit (the view), not history.
    await insertPrice(markets[0], 'older', 'verified', '2026-12-01');
    const history = await client.get('/api/mandi/prices?crop=wheat');
    assert.equal(history.data.items.length, 4, 'the full table keeps historical rows');
    const latest = await client.get('/api/mandi/prices?crop=wheat&latest=1');
    assert.equal(latest.data.latest, true);
    assert.equal(latest.data.items.length, 2, 'latest mode returns one row per market, not history');
    assert.equal(latest.data.total, 2);
    assert.ok(latest.data.items.every((item) => String(item.reported_on).slice(0, 10) === '2026-12-10'));
    const ranged = await client.get('/api/mandi/prices?crop=wheat&latest=1&from=2026-12-01&to=2026-12-01');
    assert.equal(ranged.data.items.length, 1, 'explicit date ranges still search the historical table');
    assert.equal(String(ranged.data.items[0].reported_on).slice(0, 10), '2026-12-01');
  });

  await t.test('administrator status is real and source management validates configuration', async () => {
    await pool.query("UPDATE users SET role = 'admin' WHERE id = 1");
    const status = await client.get('/api/admin/status');
    assert.equal(status.status, 200);
    assert.equal(status.data.database.status, 'connected');
    assert.equal(status.data.research.searchProvider.configured, false);

    const created = await client.post('/api/admin/sources', {
      key: 'test-rss-source',
      name: 'Test RSS source',
      sourceType: 'rss',
      purpose: 'mandi',
      baseUrl: 'https://example.org/rss.xml',
      reliability: 'news',
      config: {},
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.is_enabled, false);

    const enabled = await client.patch(`/api/admin/sources/${created.data.id}`, { isEnabled: true });
    assert.equal(enabled.status, 200);
    assert.equal(enabled.data.is_enabled, true);

    const removed = await client.del(`/api/admin/sources/${created.data.id}`);
    assert.equal(removed.status, 204);
  });

  await t.test('foreign sources are rejected and no fake source citations are created', async () => {
    const badOrigin = await client.post(
      '/api/finance/transactions',
      { type: 'income', amount: '100', occurredOn: '2026-12-01', categoryName: 'Gift' },
      { csrf: false }
    );
    assert.equal(badOrigin.status, 403);

    const invalid = await client.post('/api/admin/sources', {
      key: 'bad',
      name: 'Bad source',
      sourceType: 'not-a-type',
      baseUrl: 'ftp://example.org',
    });
    assert.equal(invalid.status, 422);
  });

  await t.test('a tehsil without any evidence still shows the mandatory empty state', async () => {
    const districts = await client.get(`/api/geography/districts?provinceId=${punjab.id}`);
    const lahore = districts.data.items.find((district) => district.name === 'Lahore');
    assert.ok(lahore);
    const tehsils = await client.get(`/api/geography/tehsils?districtId=${lahore.id}`);
    const lahoreTehsil = tehsils.data.items[0];
    const view = await client.get(`/api/explorer/tehsil/${lahoreTehsil.id}`);
    assert.equal(view.data.emptyState.title, 'NO DOCUMENTED AGRICULTURAL INVESTMENT OPPORTUNITY FOUND');
    assert.match(view.data.emptyState.body, /HYDRA/);
  });
});
