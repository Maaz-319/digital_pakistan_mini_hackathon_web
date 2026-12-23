import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAY, SLA_HOURS, STATUSES, STATUS_GROUPS, bandOf, computeHealth, computePriority, distanceM, suggestHazard } from '../../shared/rules.ts';

const now = Date.UTC(2026, 11, 24);

test('priority uses the 40/30/20/10 weights', () => {
  const top = computePriority({ severity: 4, impact: 4, confirmations: 3, createdAt: now - 30 * DAY, hazard: null }, now);
  assert.equal(top.score, 100);
  assert.deepEqual(top.factors.map((f) => f.points), [40, 30, 20, 10]);
  assert.equal(top.level, 'CRITICAL');
  const low = computePriority({ severity: 1, impact: 1, confirmations: 0, createdAt: now, hazard: null }, now);
  assert.equal(low.score, 18); // 10 + 7.5, rounded
  assert.equal(low.level, 'LOW');
});

test('extra confirmations and age are capped', () => {
  const a = computePriority({ severity: 2, impact: 2, confirmations: 3, createdAt: now - 30 * DAY, hazard: null }, now);
  const b = computePriority({ severity: 2, impact: 2, confirmations: 50, createdAt: now - 400 * DAY, hazard: null }, now);
  assert.equal(a.score, b.score);
});

test('a safety hazard overrides the level but not the score', () => {
  const p = computePriority({ severity: 1, impact: 1, confirmations: 0, createdAt: now, hazard: 'OPEN_MANHOLE' }, now);
  assert.equal(p.level, 'CRITICAL');
  assert.equal(p.override, true);
  assert.equal(p.score, 18);
  assert.equal(SLA_HOURS[p.level], 24);
});

test('health score is withheld below 10 active users or without a resident figure', () => {
  assert.equal(computeHealth({ population: 1000, activeUsers: 9, total: 3, unresolved: [] }, now).state, 'INSUFFICIENT');
  assert.equal(computeHealth({ population: null, activeUsers: 20, total: 3, unresolved: [] }, now).state, 'INSUFFICIENT');
});

test('health score stays between 0 and 100', () => {
  const best = computeHealth({ population: 50_000, activeUsers: 10, total: 5, unresolved: [] }, now);
  assert.ok(best.state === 'OK' && best.score === 100);
  const worst = computeHealth({ population: 500, activeUsers: 10, total: 60, unresolved: Array.from({ length: 60 }, () => ({ severity: 4, impact: 4, createdAt: now - 90 * DAY })) }, now);
  assert.ok(worst.state === 'OK' && worst.score === 0 && worst.penalty === 100);
});

test('health bands use the published cut-offs', () => {
  assert.deepEqual([80, 79, 60, 59, 40, 39].map(bandOf), ['HEALTHY', 'MINOR', 'MINOR', 'MODERATE', 'MODERATE', 'CRITICAL']);
});

test('distance is accurate at the 30 metre scale', () => {
  assert.ok(Math.abs(distanceM(31.5, 74.3, 31.5 + 30 / 111_195, 74.3) - 30) < 0.2);
});

test('hazard wording is recognised in English, Roman Urdu and Urdu', () => {
  assert.equal(suggestHazard('There is an open manhole here'), 'OPEN_MANHOLE');
  assert.equal(suggestHazard('Manhole cover is missing'), 'OPEN_MANHOLE');
  assert.equal(suggestHazard('bijli ki taar giri hui hai'), 'LIVE_WIRE');
  assert.equal(suggestHazard('یہاں کھلا مین ہول ہے'), 'OPEN_MANHOLE');
  assert.equal(suggestHazard('Garbage near the open market'), null);
});

test('every status belongs to exactly one filter group', () => {
  assert.deepEqual(Object.values(STATUS_GROUPS).flat().sort(), [...STATUSES].sort());
});
