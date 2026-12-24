'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');

const { buildLocationIndex, matchLocations } = require('../../server/research/extractors/locations');
const { extractFinancialEstimates } = require('../../server/research/extractors/financial');
const { classifyOpportunity } = require('../../server/research/extractors/classify');
const { canonicalUrl, normalizeTitle, slugify } = require('../../server/research/extractors/text');
const { parseReportedDate, parsePrice, extractCellStreamRecords } = require('../../server/research/mandi-pipeline');

const geo = buildLocationIndex({
  provinces: [
    { id: 1, name: 'Punjab' },
    { id: 2, name: 'Sindh' },
  ],
  districts: [
    { id: 10, province_id: 1, name: 'Sheikhupura' },
    { id: 11, province_id: 1, name: 'Lahore' },
    { id: 20, province_id: 2, name: 'Karachi' },
  ],
  tehsils: [
    { id: 100, district_id: 10, name: 'Muridke' },
    { id: 101, district_id: 10, name: 'Sharak Pur' },
    { id: 102, district_id: 11, name: 'Model Town' },
    { id: 200, district_id: 20, name: 'Gulshan' },
  ],
});

test('location matching attributes the deepest named unit', () => {
  const result = matchLocations('Tractor rental point opened in Muridke, Sheikhupura, Punjab.', geo);
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].level, 'tehsil');
  assert.equal(result.matches[0].tehsilId, 100);
  assert.equal(result.matches[0].districtId, 10);
  assert.equal(result.matches[0].provinceId, 1);
});

test('district mentions stay district-level', () => {
  const result = matchLocations('Cold storage project in Sheikhupura.', geo);
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].level, 'district');
  assert.equal(result.matches[0].districtId, 10);
});

test('no location is invented from unrelated text', () => {
  const result = matchLocations('A general article about wheat prices in Pakistan.', geo);
  assert.equal(result.matches.length, 0);
});

test('money is only extracted with a PKR marker and a financial context', () => {
  const capital = extractFinancialEstimates(
    'The initial investment for the rice mill is PKR 1.2 million, according to the project document.'
  );
  assert.equal(capital.length, 1);
  assert.equal(capital[0].estimateType, 'capital');
  assert.equal(capital[0].amountMin, 1_200_000);

  const machinery = extractFinancialEstimates(
    'A new tractor costs Rs 5-7 lakh according to the dealer price list.'
  );
  assert.equal(machinery.length, 1);
  assert.equal(machinery[0].estimateType, 'machinery_price');
  assert.equal(machinery[0].amountMin, 500_000);
  assert.equal(machinery[0].amountMax, 700_000);

  const marketRate = extractFinancialEstimates('Wheat was quoted at Rs 3,200 per maund today.');
  assert.equal(marketRate.length, 0, 'a mandi price is not an investment estimate');

  const noCurrency = extractFinancialEstimates('Investment of 1.2 million was planned.');
  assert.equal(noCurrency.length, 0);
});

test('opportunity relevance rejects general news and accepts real agricultural investment signals', () => {
  const { assessOpportunityRelevance } = require('../../server/research/opportunity-pipeline');
  assert.equal(assessOpportunityRelevance('Security forces kill 20 terrorists in Harnai').accepted, false);
  assert.equal(assessOpportunityRelevance('Senate panel orders end to wheat blockades').accepted, false);
  assert.equal(assessOpportunityRelevance('Rain and snowfall predicted in upper parts').accepted, false);
  assert.equal(assessOpportunityRelevance('Government announces PKR 5 million subsidy for solar irrigation project in Muridke').accepted, true);
  assert.equal(assessOpportunityRelevance('Tractor rental service for farmers available for rent in Sheikhupura').accepted, true);
  assert.equal(assessOpportunityRelevance('Rice mill for sale in Sheikhupura').accepted, true);
  assert.equal(assessOpportunityRelevance('Cold storage project approved for Multan').accepted, true);
});

test('classification never treats an old announcement as active', () => {
  const oldAnnouncement = classifyOpportunity({
    title: 'Government announced a dairy scheme',
    text: 'The department announced a subsidy for dairy farmers.',
    publishedAt: '2022-01-10T00:00:00Z',
    sourceReliability: 'official',
  });
  assert.equal(oldAnnouncement.classification, 'historical');
  assert.equal(oldAnnouncement.status, 'historical');

  const freshAnnouncement = classifyOpportunity({
    title: 'Government announces solar irrigation subsidy',
    text: 'The agriculture department announced a subsidy.',
    publishedAt: new Date().toISOString(),
    sourceReliability: 'official',
  });
  assert.equal(freshAnnouncement.classification, 'official_project');
  assert.equal(freshAnnouncement.status, 'announced');

  const activeBusiness = classifyOpportunity({
    title: 'Tractor rental service available for rent',
    text: 'Our established service offers rental tractors with drivers.',
    publishedAt: new Date().toISOString(),
    sourceReliability: 'marketplace',
  });
  assert.equal(activeBusiness.classification, 'active_business');
  assert.equal(activeBusiness.status, 'active');

  const neutral = classifyOpportunity({
    title: 'Wheat cultivation notes',
    text: 'A general article about wheat.',
    publishedAt: new Date().toISOString(),
    sourceReliability: 'news',
  });
  assert.equal(neutral.classification, 'researched');
  assert.equal(neutral.status, 'unverified');
});

test('mandi dates are parsed only from explicit formats', () => {
  assert.equal(parseReportedDate('2026-12-23'), '2026-12-23');
  assert.equal(parseReportedDate('23-12-2026'), '2026-12-23');
  assert.equal(parseReportedDate('23/12/2026'), '2026-12-23');
  assert.equal(parseReportedDate('23 Dec 2026'), '2026-12-23');
  assert.equal(parseReportedDate('Dec 23, 2026'), '2026-12-23');
  assert.equal(parseReportedDate('Dated:23-12-2026'), '2026-12-23');
  assert.equal(parseReportedDate('31-02-2026'), null);
  assert.equal(parseReportedDate('yesterday'), null);
  assert.equal(parseReportedDate(''), null);
});

test('AMIS-style flat cell streams are parsed without inventing rows', () => {
  const html = `<table>
    <tr>
      <td>Dated:23-12-2026</td><td>Graph</td><td>Min</td><td>Max</td><td>FQP</td><td>Quantity</td>
    </tr>
    <tr><td>Grains</td></tr>
    <tr>
      <td>1 <a href="http://www.amis.pk/ViewPrices.aspx?searchType=0&commodityId=1">Wheat</a></td>
      <td><a href="chart">Graph</a></td><td>3200</td><td>3400</td><td>3300</td><td>-</td>
    </tr>
    <tr>
      <td>2 <a href="http://www.amis.pk/ViewPrices.aspx?searchType=0&commodityId=3">Rice</a></td>
      <td><a href="chart">Graph</a></td><td>-</td><td>-</td><td>-</td><td>-</td>
    </tr>
  </table>`;
  const source = {
    base_url: 'http://www.amis.pk/ViewPrices.aspx?searchType=1&commodityId=83',
    config: {
      mandiMapping: {
        defaults: { marketName: 'Muridke', districtId: 128, provinceId: 6, unit: '100 kg' },
      },
    },
  };
  const { records, reportedOn } = extractCellStreamRecords(html, source);
  assert.equal(reportedOn, '2026-12-23');
  assert.equal(records.length, 1, 'a row without any price is not a record');
  assert.equal(records[0].cropName, 'Wheat');
  assert.equal(records[0].priceMin, 3200);
  assert.equal(records[0].priceMax, 3400);
  assert.equal(records[0].priceModal, 3300);
  assert.equal(records[0].unit, '100 kg');
  assert.equal(records[0].marketName, 'Muridke');
  assert.equal(records[0].reportedOn, '2026-12-23');
});

test('price parsing keeps only real positive numbers', () => {
  assert.equal(parsePrice('3,200.50'), 3200.5);
  assert.equal(parsePrice('Rs. 1,100'), 1100);
  assert.equal(parsePrice(''), null);
  assert.equal(parsePrice('n/a'), null);
  assert.equal(parsePrice('0'), null);
});

test('URLs are canonicalized for duplicate detection', () => {
  assert.equal(
    canonicalUrl('https://Example.org/news/item/?utm_source=x&fbclid=y#top'),
    'https://example.org/news/item'
  );
  assert.equal(canonicalUrl('not a url'), null);
  assert.equal(normalizeTitle('Wheat Rates: Muridke!'), 'wheat rates muridke');
  assert.equal(slugify('Rice Husk Briquettes'), 'rice-husk-briquettes');
});
