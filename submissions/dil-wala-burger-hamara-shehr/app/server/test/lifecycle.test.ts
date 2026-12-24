/** Runs the whole complaint lifecycle over HTTP against a temporary database. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';

const dir = mkdtempSync(join(tmpdir(), 'hamara-shehr-test-'));
process.env.DATA_DIR = dir;
process.env.GEOCODER_URL = '';
const { createApp } = await import('../src/app.ts');
const { config } = await import('../src/config.ts');
const { db, get, run } = await import('../src/db.ts');
const { DEMO_PASSWORD, seed, topUpCities } = await import('../src/seed.ts');
const { sweepUnconfirmed } = await import('../src/services/complaints.ts');

let base = '';
let server: ReturnType<ReturnType<typeof createApp>['listen']>;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

class Client {
  cookie = '';
  async call(method: string, path: string, body?: unknown) {
    const form = body instanceof FormData;
    const r = await fetch(`${base}/api${path}`, { method, headers: { cookie: this.cookie, ...(body && !form ? { 'content-type': 'application/json' } : {}) }, body: form ? body : body ? JSON.stringify(body) : undefined });
    const set = r.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    return { status: r.status, body: (await r.json()) as any };
  }
  get = (p: string) => this.call('GET', p);
  post = (p: string, b?: unknown) => this.call('POST', p, b ?? {});
}
const as = async (email: string) => {
  const c = new Client();
  assert.equal((await c.post('/auth/login', { email, password: DEMO_PASSWORD })).status, 200, email);
  return c;
};
const form = (fields: Record<string, string | number>, photo: Buffer | null = PNG, name = 'p.png') => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, String(v));
  if (photo) f.append('photos', new Blob([new Uint8Array(photo)], { type: 'image/png' }), name);
  return f;
};
const report = (over: Record<string, string | number> = {}) => form({ title: 'Garbage outside the gate', description: 'A large pile of garbage outside the main gate.', categoryId: cat('garbage'), lat: 31.4712, lng: 74.2701, accuracy: 12, locationSource: 'GPS', address: 'Test street', severity: 3, impact: 2, ...over });
const cat = (k: string) => get('SELECT id FROM categories WHERE key = ?', k)!.id as number;

let ayesha: Client, bilal: Client, sana: Client, hamza: Client, officer: Client, admin: Client;
before(async () => {
  seed();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  [ayesha, bilal, sana, hamza, officer, admin] = await Promise.all(['citizen', 'citizen2', 'citizen3', 'citizen4', 'officer', 'admin'].map((n) => as(`${n}@demo.example`)));
});
after(async () => {
  await new Promise((r) => server.close(r));
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test('report → verify → accept → assign → progress → resolve → confirm', async () => {
  const before = (await ayesha.get('/analytics')).body.totals;
  const made = await ayesha.post('/complaints', report());
  assert.equal(made.status, 201, JSON.stringify(made.body));
  const id = made.body.ref;
  assert.match(id, /^HS-\d{4,}$/);
  assert.ok((await new Client().get('/complaints/map')).body.items.some((c: any) => c.ref === id), 'visible on the public map');

  assert.equal((await ayesha.post(`/complaints/${id}/verify`, form({}, null))).status, 403, 'cannot confirm own report');
  const low = (await bilal.get(`/complaints/${id}`)).body.priority.score;
  assert.equal((await bilal.post(`/complaints/${id}/verify`, form({ note: 'I saw it' }, null))).body.confirmations, 1);
  assert.equal((await bilal.post(`/complaints/${id}/verify`, form({}, null))).status, 409, 'one confirmation per account');
  assert.ok((await bilal.get(`/complaints/${id}`)).body.priority.score > low, 'confirmation raises priority');
  assert.equal((await ayesha.get('/contributions')).body.items.some((p: any) => p.ref === id), false, 'no points before verification');
  await sana.post(`/complaints/${id}/verify`, form({}, null));
  const v = await hamza.post(`/complaints/${id}/verify`, form({}, PNG));
  assert.equal(v.body.status, 'VERIFIED');
  assert.ok(v.body.dueAt, 'deadline starts once verified');
  assert.equal((await ayesha.get('/contributions')).body.items.filter((p: any) => p.ref === id).length, 1);

  assert.equal((await officer.post(`/complaints/${id}/resolve`, form({ note: 'Done already' }))).status, 409, 'cannot skip steps');
  assert.equal((await officer.post(`/complaints/${id}/accept`)).body.status, 'ACCEPTED');
  const worker = (await officer.get('/officer/workers')).body.items[0].id;
  assert.equal((await officer.post(`/complaints/${id}/assign`, { workerId: worker })).body.status, 'ASSIGNED');
  assert.equal((await officer.post(`/complaints/${id}/progress`, form({ note: 'Loader on site' }, null))).body.status, 'IN_PROGRESS');
  assert.equal((await officer.post(`/complaints/${id}/resolve`, form({ note: 'Cleared the pile' }, null))).status, 400, 'photo is required');
  assert.equal((await officer.post(`/complaints/${id}/resolve`, form({ note: 'Cleared the pile' }))).body.status, 'AWAITING_CONFIRMATION');

  assert.ok((await ayesha.get('/notifications')).body.items.some((n: any) => n.ref === id && n.type === 'RESOLUTION'));
  assert.equal((await officer.post(`/complaints/${id}/resolution-vote`, form({ vote: 'CONFIRM' }, null))).status, 403, 'officers cannot close their own work');
  const done = await ayesha.post(`/complaints/${id}/resolution-vote`, form({ vote: 'CONFIRM' }, null));
  assert.equal(done.body.status, 'RESOLVED');
  assert.equal(done.body.ledger.intact, true);
  const now = (await ayesha.get('/analytics')).body.totals;
  assert.equal(now.resolved, before.resolved + 1);
  assert.equal(now.total, before.total + 1);
  assert.equal((await ayesha.get('/contributions')).body.items.filter((p: any) => p.ref === id).length, 1, 'no duplicate reward');
});

async function toResolution(over = {}) {
  const id = (await ayesha.post('/complaints', report(over))).body.ref;
  await bilal.post(`/complaints/${id}/verify`, form({}, null));
  await officer.post(`/complaints/${id}/accept`);
  await officer.post(`/complaints/${id}/assign`, { workerId: (await officer.get('/officer/workers')).body.items[0].id });
  assert.equal((await officer.post(`/complaints/${id}/resolve`, form({ note: 'Work finished' }))).body.status, 'AWAITING_CONFIRMATION');
  return id as string;
}

test('one rejection goes to admin review and two reopen the complaint', async () => {
  const id = await toResolution({ lat: 31.475, lng: 74.275 });
  assert.equal((await sana.post(`/complaints/${id}/resolution-vote`, form({ vote: 'CONFIRM' }, null))).status, 403, 'uninvolved citizens cannot vote');
  assert.equal((await ayesha.post(`/complaints/${id}/resolution-vote`, form({ vote: 'REJECT', comment: 'Still dirty' }, null))).body.status, 'DISPUTED');
  assert.ok((await admin.get('/admin/disputes')).body.items.some((d: any) => d.ref === id));
  assert.equal((await ayesha.post(`/complaints/${id}/resolution-vote`, form({ vote: 'REJECT', comment: 'Still dirty' }, null))).status, 403, 'one answer per repair');
  assert.equal((await bilal.post(`/complaints/${id}/resolution-vote`, form({ vote: 'REJECT', comment: 'Nothing changed' }, null))).body.status, 'REOPENED');
});

test('an admin can rule on a dispute', async () => {
  const id = await toResolution({ lat: 31.476, lng: 74.276 });
  await ayesha.post(`/complaints/${id}/resolution-vote`, form({ vote: 'REJECT', comment: 'Still dirty' }, null));
  assert.equal((await officer.post(`/admin/disputes/${id}`, { decision: 'ACCEPT_FIX', note: 'Looks clean to me' })).status, 403);
  assert.equal((await admin.post(`/admin/disputes/${id}`, { decision: 'ACCEPT_FIX', note: 'Photos show the site is clean' })).status, 200);
  const c = (await ayesha.get(`/complaints/${id}`)).body;
  assert.equal(c.status, 'RESOLVED_UNCONFIRMED');
  assert.equal(c.viewer.canVote, false);
});

test('silence for 7 days closes as unconfirmed, not resolved', async () => {
  const id = await toResolution({ lat: 31.477, lng: 74.277 });
  assert.equal(sweepUnconfirmed(Date.now() + 6.9 * 86_400_000) >= 0, true);
  assert.equal((await ayesha.get(`/complaints/${id}`)).body.status, 'AWAITING_CONFIRMATION');
  sweepUnconfirmed(Date.now() + 7.01 * 86_400_000);
  assert.equal((await ayesha.get(`/complaints/${id}`)).body.status, 'RESOLVED_UNCONFIRMED');
});

test('a safety hazard skips verification and gets a 24 hour deadline', async () => {
  const id = (await bilal.post('/complaints', report({ categoryId: cat('sewerage'), hazard: 'OPEN_MANHOLE', severity: 1, impact: 1 }))).body.ref;
  const c = (await bilal.get(`/complaints/${id}`)).body;
  assert.equal(c.priority.level, 'CRITICAL');
  assert.ok(Math.abs(c.dueAt - c.createdAt - 86_400_000) < 1000);
});

test('nearby reports in the same category become candidates and are never merged automatically', async () => {
  const a = (await ayesha.post('/complaints', report({ lat: 31.46, lng: 74.26 }))).body.ref;
  assert.equal((await bilal.get(`/complaints/nearby-duplicates?lat=31.4601&lng=74.26&categoryId=${cat('garbage')}`)).body.items[0].ref, a);
  assert.equal((await bilal.get(`/complaints/nearby-duplicates?lat=31.4604&lng=74.26&categoryId=${cat('garbage')}`)).body.items.length, 0, '44 metres is too far');
  const b = (await bilal.post('/complaints', report({ lat: 31.4601, lng: 74.26 }))).body.ref;
  const c = (await officer.get(`/complaints/${b}`)).body;
  assert.equal(c.status, 'PENDING');
  assert.equal(c.duplicates[0].ref, a);
  assert.equal((await officer.post(`/complaints/${b}/duplicates/${c.duplicates[0].id}`, { decision: 'CONFIRMED' })).body.status, 'REJECTED');
});

test('an upheld flag closes the report, or is recorded as upheld if it is already closed', async () => {
  const made = async (lng: number) => {
    const id = (await ayesha.post('/complaints', report({ lat: 31.455, lng }))).body.ref;
    assert.equal((await bilal.post(`/complaints/${id}/flag`, { reason: 'There is nothing at this place' })).status, 200);
    return { id, flag: (await admin.get('/admin/flags')).body.items.find((x: any) => x.ref === id).id };
  };
  const open = await made(74.25);
  await admin.post(`/admin/flags/${open.flag}`, { decision: 'UPHELD', note: 'Checked on site, nothing there' });
  assert.equal((await ayesha.get(`/complaints/${open.id}`)).body.status, 'REJECTED');

  const closed = await made(74.255);
  await officer.post(`/complaints/${closed.id}/reject`, { reason: 'We visited and found no garbage' });
  await admin.post(`/admin/flags/${closed.flag}`, { decision: 'UPHELD', note: 'Agreed with the department' });
  const types = (await ayesha.get(`/complaints/${closed.id}`)).body.events.map((e: any) => e.type);
  assert.ok(types.includes('FLAG_UPHELD') && !types.includes('FLAG_DISMISSED'), types.join());
});

test('a report sent without an address gets one afterwards', async () => {
  const osm = createServer((_q, r) => r.setHeader('content-type', 'application/json').end(JSON.stringify({ address: { road: 'Canal Road', suburb: 'Johar Town', city: 'Lahore' } }))).listen(0);
  await new Promise((r) => osm.once('listening', r));
  config.geocoderUrl = `http://127.0.0.1:${(osm.address() as AddressInfo).port}`;
  try {
    const id = (await ayesha.post('/complaints', report({ address: '', lat: 31.4655, lng: 74.2655 }))).body.ref;
    let address = '';
    for (let i = 0; i < 40 && !address; i++) {
      await new Promise((r) => setTimeout(r, 50));
      address = (await ayesha.get(`/complaints/${id}`)).body.address;
    }
    assert.equal(address, 'Canal Road, Johar Town, Lahore');
  } finally {
    config.geocoderUrl = '';
    osm.close();
  }
});

test('uploads are checked by content, not by name', async () => {
  const f = report();
  f.delete('photos');
  f.append('photos', new Blob(['<script>alert(1)</script>........'], { type: 'image/png' }), 'evil.png');
  assert.equal((await ayesha.post('/complaints', f)).status, 400);
  assert.equal((await ayesha.post('/complaints', report({ title: 'x' }))).body.fields.title.length > 0, true);
  assert.equal((await ayesha.post('/complaints', report({ lat: 51.5, lng: 0 }))).status, 400, 'outside Pakistan');
});

test('a retried submission does not create a second complaint', async () => {
  const clientKey = crypto.randomUUID();
  const a = await ayesha.post('/complaints', report({ clientKey, lat: 31.48, lng: 74.28 }));
  const b = await ayesha.post('/complaints', report({ clientKey, lat: 31.48, lng: 74.28 }));
  assert.equal(a.body.ref, b.body.ref);
  assert.equal(b.status, 200);
});

test('roles and departments are enforced on the server', async () => {
  const anon = new Client();
  assert.equal((await anon.post('/complaints', report())).status, 401);
  assert.equal((await ayesha.get('/admin/users')).status, 403);
  assert.equal((await officer.get('/admin/users')).status, 403);
  assert.equal((await officer.post('/complaints', report())).status, 403);
  const id = (await ayesha.post('/complaints', report({ categoryId: cat('road'), lat: 31.49, lng: 74.29 }))).body.ref;
  assert.equal((await officer.post(`/complaints/${id}/accept`)).status, 403, 'sanitation cannot act on a road complaint');
  const reg = await anon.post('/auth/register', { name: 'New Person', email: 'new@test.example', password: 'abcd12345', role: 'ADMIN' });
  assert.equal(reg.body.user.role, 'CITIZEN', 'role cannot be chosen at registration');
  assert.equal((await new Client().post('/auth/login', { email: 'new@test.example', password: 'wrong-password1' })).status, 401);
});

test('suspending an account ends its session immediately', async () => {
  const c = new Client();
  const uid = (await c.post('/auth/register', { name: 'Short Stay', email: 'short@test.example', password: 'abcd12345' })).body.user.id;
  assert.equal((await admin.call('PATCH', `/admin/users/${uid}`, { active: false })).status, 200);
  assert.equal((await c.get('/auth/me')).body.user, null);
  assert.equal((await c.get('/notifications')).status, 401);
});

test('history cannot be edited or deleted, even directly in the database', () => {
  assert.throws(() => run("UPDATE events SET note = 'changed' WHERE id = 1"), /append-only/);
  assert.throws(() => run('DELETE FROM events WHERE id = 1'), /append-only/);
  assert.throws(() => run('DELETE FROM complaints WHERE id = 1001'), /cannot be deleted/);
});

test('seeded areas show scores, or say there is not enough data', async () => {
  const items = (await ayesha.get('/health-scores')).body.items;
  assert.equal(items.find((a: any) => a.name === 'Township').health.state, 'INSUFFICIENT');
  assert.equal(items.find((a: any) => a.name === 'Gulberg').health.state, 'OK');
  for (const p of ['/admin/overview', '/admin/flags', '/admin/duplicates', '/admin/departments', '/admin/areas', '/admin/audit?q=HS-1001', '/admin/users?q=resident', '/admin/complaints'])
    assert.equal((await admin.get(p)).status, 200, p);
  assert.equal((await officer.get('/dashboard/officer')).status, 200);
  assert.equal((await ayesha.get('/dashboard/citizen')).status, 200);
});

test('analytics and filters can be narrowed to a city, an area and a period', async () => {
  const anon = new Client();
  const everything = (await anon.get('/analytics')).body;
  const karachi = (await anon.get('/analytics?city=karachi')).body;
  assert.ok(karachi.totals.total > 0 && karachi.totals.total < everything.totals.total);
  assert.equal(karachi.totals.total, (await anon.get('/complaints?city=karachi&pageSize=1')).body.total, 'the chart and the list count the same records');
  assert.equal(karachi.demoRecords, karachi.totals.total, 'demo records are reported as such');
  assert.ok(karachi.areas.length && karachi.areas.every((a: any) => a.city === 'karachi'));
  assert.equal(karachi.categories.reduce((s: number, c: any) => s + c.count, 0), karachi.totals.total);
  assert.equal(karachi.priorities.reduce((s: number, p: any) => s + p.open + p.closed, 0), karachi.totals.total);

  const day = (ago: number) => new Date(Date.now() - ago * 86_400_000 + 5 * 3_600_000).toISOString().slice(0, 10);
  const range = `from=${day(30)}&to=${day(0)}`;
  const recent = (await anon.get(`/analytics?${range}`)).body;
  assert.ok(recent.totals.total > 0 && recent.totals.total < everything.totals.total);
  assert.equal(recent.trend.day.reduce((s: number, d: any) => s + d.reported, 0), recent.totals.total, 'the daily chart adds up to the total');
  // Counted from dates, because an earlier test closed some reports a week in the future.
  assert.equal(recent.trend.day.at(-1).pending, get('SELECT COUNT(*) n FROM complaints WHERE closed_at IS NULL OR closed_at > ?', Date.now())!.n, 'the backlog line ends at what is open now');
  assert.equal(recent.totals.total, (await anon.get(`/complaints?${range}`)).body.total);

  assert.equal((await anon.get('/analytics?city=atlantis')).status, 400);
  assert.equal((await anon.get('/complaints?from=yesterday')).status, 400);
});

test('complaint lists sort by column in both directions', async () => {
  const anon = new Client();
  const ids = async (q: string) => (await anon.get(`/complaints?pageSize=100&${q}`)).body.items.map((c: any) => c.id);
  const up = await ids('sort=id&dir=asc');
  assert.deepEqual(up, [...up].sort((a, b) => a - b));
  assert.deepEqual((await ids('sort=id&dir=desc')).slice(0, 5), (await ids('')).slice().sort((a: number, b: number) => b - a).slice(0, 5));
  const scores = (await anon.get('/complaints?pageSize=100&sort=priority&dir=asc')).body.items.filter((c: any) => !c.priority.override).map((c: any) => c.priority.score);
  assert.deepEqual(scores, [...scores].sort((a, b) => a - b));
});

test('every city is listed, and a city with too few active people gets no score', async () => {
  const items = (await new Client().get('/cities')).body.items;
  assert.equal(items.length, 12);
  const karachi = items.find((c: any) => c.key === 'karachi');
  assert.equal(karachi.health.state, 'OK');
  assert.equal(items.find((c: any) => c.key === 'quetta').health.state, 'INSUFFICIENT');
  assert.equal(topUpCities(), 0, 'demo cities are never added twice');
});

test('people can edit their profile and change their password', async () => {
  const c = new Client();
  await c.post('/auth/register', { name: 'Settings Person', email: 'settings@test.example', password: 'abcd12345' });
  const other = new Client();
  await other.post('/auth/login', { email: 'settings@test.example', password: 'abcd12345' });
  const areaId = get("SELECT id FROM areas WHERE name = 'Gulberg'")!.id;
  const saved = (await c.call('PATCH', '/auth/me', { name: 'New Name', areaId, role: 'ADMIN' })).body.user;
  assert.deepEqual([saved.name, saved.area.name, saved.role], ['New Name', 'Gulberg', 'CITIZEN']);
  assert.equal((await c.post('/auth/password', { current: 'wrong-one-1', next: 'efgh67890' })).status, 400);
  assert.equal((await c.post('/auth/password', { current: 'abcd12345', next: 'efgh67890' })).status, 200);
  assert.equal((await c.get('/auth/me')).body.user.name, 'New Name', 'this device stays signed in');
  assert.equal((await other.get('/auth/me')).body.user, null, 'other devices are signed out');
  assert.equal((await new Client().post('/auth/login', { email: 'settings@test.example', password: 'efgh67890' })).status, 200);
  assert.equal((await bilal.post('/auth/password', { current: DEMO_PASSWORD, next: 'efgh67890' })).status, 409, 'shared demo passwords stay');
  assert.equal((await new Client().call('PATCH', '/auth/me', { name: 'Nobody' })).status, 401);
});

test('a home area that is not on the list works at once, and the administrator decides', async () => {
  const join = async (n: string, newArea: object, extra = {}) => { const c = new Client(); const r = await c.post('/auth/register', { name: `Person ${n}`, email: `area-${n}@test.example`, password: 'abcd12345', newArea, ...extra }); return { c, r }; };
  const missing = await join('none', { name: 'Chak 14' });
  assert.equal(missing.r.status, 400);
  assert.ok(missing.r.body.fields['newArea.lat'], 'a pin is asked for, never guessed');
  assert.equal((await join('london', { name: 'Soho', lat: 51.5, lng: -0.13 })).r.status, 400, 'outside Pakistan');
  assert.equal(get("SELECT COUNT(*) n FROM users WHERE email LIKE 'area-%'")!.n, 0, 'a refused sign-up leaves no account');

  const a = await join('a', { name: '  Kot  Radha ', lat: 31.171239, lng: 74.101231 }, { areaId: 1 });
  assert.equal(a.r.status, 201);
  assert.equal(a.r.body.user.area, null);
  assert.deepEqual(a.r.body.user.ownArea, { name: 'Kot Radha', lat: 31.171, lng: 74.101, status: 'OPEN', note: '' });
  const b = await join('b', { name: 'kot radha', lat: 31.175, lng: 74.105 });
  const far = await join('far', { name: 'Kot Radha', lat: 30.2, lng: 71.5 });
  const reported = (await a.c.post('/complaints', report({ lat: 31.1712, lng: 74.1012 }))).body.ref;
  assert.equal((await b.c.get(`/complaints/${reported}`)).body.area, null, 'a report outside every listed area is accepted');
  assert.equal((await b.c.get('/dashboard/citizen')).body.needsConfirmation[0].ref, reported, 'and neighbours who marked that place see it first');

  assert.equal((await a.c.get('/admin/area-requests')).status, 403);
  const open = (await admin.get('/admin/area-requests')).body.items;
  assert.equal(open.length, 3);
  assert.equal((await admin.get('/admin/overview')).body.areaRequests, 3);
  assert.deepEqual([open[0].name, open[0].inside, open[0].reports], ['Kot Radha', null, 1]);
  assert.ok(!JSON.stringify(open).includes('@'), 'no email address is shown');
  assert.equal((await admin.post('/admin/areas', { requestId: open[0].id, name: 'Kot Radha Kishan', lat: 31.171, lng: 74.101, radiusM: 1500 })).status, 201);
  for (const x of [a, b]) {
    const me = (await x.c.get('/auth/me')).body.user;
    assert.deepEqual([me.area.name, me.ownArea], ['Kot Radha Kishan', null], 'both people who asked get it');
    assert.equal((await x.c.get('/notifications')).body.items.filter((n: any) => n.type === 'AREA_ADDED').length, 1);
  }
  assert.equal((await b.c.get(`/complaints/${reported}`)).body.area.name, 'Kot Radha Kishan', 'earlier reports there join the area');
  assert.equal((await far.c.get('/auth/me')).body.user.ownArea.status, 'OPEN', 'the same name in another city waits for its own answer');

  const left = (await admin.get('/admin/area-requests')).body.items;
  assert.equal(left.length, 1);
  assert.equal((await admin.post(`/admin/area-requests/${left[0].id}`, { areaId: null, note: 'no' })).status, 400, 'a refusal needs a reason');
  assert.equal((await admin.post(`/admin/area-requests/${left[0].id}`, { areaId: null, note: 'This is the name of a shop, not an area.' })).status, 200);
  assert.equal((await admin.post(`/admin/area-requests/${left[0].id}`, { areaId: 1, note: '' })).status, 404, 'a request is answered once');
  const mine = (await far.c.get('/auth/me')).body.user.ownArea;
  assert.deepEqual([mine.status, mine.note], ['DECLINED', 'This is the name of a shop, not an area.']);
  await far.c.call('PATCH', '/auth/me', { name: 'Renamed Person', newArea: { name: mine.name, lat: mine.lat, lng: mine.lng } });
  assert.equal((await far.c.get('/auth/me')).body.user.ownArea.status, 'DECLINED', 'changing only the name does not ask again');
  await far.c.call('PATCH', '/auth/me', { name: 'Renamed Person', newArea: { name: 'Basti Malook', lat: 30.2, lng: 71.5 } });
  const again = (await admin.get('/admin/area-requests')).body.items;
  const listed = get("SELECT id FROM areas WHERE name = 'Gulberg'")!.id;
  assert.equal((await admin.post(`/admin/area-requests/${again[0].id}`, { areaId: listed })).status, 200);
  assert.equal((await far.c.get('/auth/me')).body.user.area.name, 'Gulberg');
});

test('system details are for administrators only', async () => {
  assert.equal((await ayesha.get('/admin/system')).status, 403);
  const s = await admin.get('/admin/system');
  assert.equal(s.status, 200);
  assert.ok(s.body.records.demoComplaints > 0 && !JSON.stringify(s.body).includes(config.jwtSecret));
});
