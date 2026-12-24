/** Attacks the running server the way a stranger would, and checks that each one is refused. */
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';

const dir = mkdtempSync(join(tmpdir(), 'hamara-shehr-security-'));
process.env.DATA_DIR = dir;
process.env.GEOCODER_URL = '';
const { createApp } = await import('../src/app.ts');
const { config } = await import('../src/config.ts');
const { db, get, run } = await import('../src/db.ts');
const { DEMO_PASSWORD, ensureAdmin, seed } = await import('../src/seed.ts');

let base = '';
let server: ReturnType<ReturnType<typeof createApp>['listen']>;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const send = (path: string, cookie = '', method = 'GET', body?: unknown) => {
  const form = body instanceof FormData;
  return fetch(`${base}${path}`, { method, headers: { cookie, ...(body && !form ? { 'content-type': 'application/json' } : {}) }, body: form ? body : body ? JSON.stringify(body) : undefined });
};
const cookieOf = (r: Response) => (r.headers.get('set-cookie') ?? '').split(';')[0];
const signIn = (email: string, password = DEMO_PASSWORD) => send('/api/auth/login', '', 'POST', { email, password });
const report = (over: Record<string, string> = {}, file: [Buffer, string, string] = [PNG, 'p.png', 'image/png']) => {
  const f = new FormData();
  const fields = { title: 'Garbage outside the gate', description: 'A large pile of garbage outside the gate.', categoryId: '1', lat: '31.4712', lng: '74.2701', locationSource: 'MANUAL', address: 'Test street', severity: '2', impact: '2', ...over };
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  f.append('photos', new Blob([new Uint8Array(file[0])], { type: file[2] }), file[1]);
  return f;
};
let citizen = '', officer = '', admin = '';
before(async () => {
  seed();
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  [citizen, officer, admin] = (await Promise.all(['citizen', 'officer', 'admin'].map((n) => signIn(`${n}@demo.example`)))).map(cookieOf);
});
after(async () => {
  await new Promise((r) => server.close(r));
  db.close();
  rmSync(dir, { recursive: true, force: true });
});

test('session cookies and pages carry protective headers', async () => {
  const r = await signIn('citizen@demo.example');
  assert.match(r.headers.get('set-cookie')!, /HttpOnly/i);
  assert.match(r.headers.get('set-cookie')!, /SameSite=Lax/i);
  const h = (await send('/api/meta')).headers;
  assert.match(h.get('content-security-policy')!, /default-src 'self'/);
  assert.doesNotMatch(h.get('content-security-policy')!, /script-src[^;]*unsafe/);
  assert.equal(h.get('x-content-type-options'), 'nosniff');
  assert.equal(h.get('x-powered-by'), null);
  assert.equal((await signIn('citizen@demo.example')).headers.get('access-control-allow-origin'), null, 'other websites cannot read answers');
});

test('forged, unsigned and changed sessions are treated as signed out', async () => {
  const id = String(get('SELECT id FROM users WHERE email = ?', 'admin@demo.example')!.id);
  const none = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: id, v: 0 })).toString('base64url')}.`;
  for (const t of [none, jwt.sign({ v: 0 }, 'a-guessed-secret-that-is-long-enough', { subject: id }), `${admin.split('=')[1].slice(0, -3)}abc`, 'nonsense'])
    assert.equal((await send('/api/admin/users', `hs_session=${t}`)).status, 401);
});

test('every staff address refuses visitors, citizens and the wrong role', async () => {
  for (const p of ['overview', 'system', 'users', 'departments', 'areas', 'area-requests', 'audit', 'disputes', 'flags', 'duplicates', 'complaints']) {
    assert.equal((await send(`/api/admin/${p}`)).status, 401, p);
    assert.equal((await send(`/api/admin/${p}`, citizen)).status, 403, p);
    assert.equal((await send(`/api/admin/${p}`, officer)).status, 403, p);
  }
  assert.equal((await send('/api/officer/complaints', citizen)).status, 403);
  assert.equal((await send('/api/admin/officers', citizen, 'POST', { name: 'X Y', email: 'x@demo.example', password: 'abcdefg1', departmentId: 1 })).status, 403);
});

test('nobody can choose their own role, points or status', async () => {
  const r = await send('/api/auth/register', '', 'POST', { name: 'Sneaky Person', email: 'sneaky@demo.example', password: 'abcdefg1', role: 'ADMIN', is_demo: 1 });
  assert.equal(r.status, 201);
  assert.equal((await r.json()).user.role, 'CITIZEN');
  const c = cookieOf(r);
  await send('/api/auth/me', c, 'PATCH', { name: 'Sneaky Person', role: 'ADMIN', active: true });
  assert.equal(get('SELECT role FROM users WHERE email = ?', 'sneaky@demo.example')!.role, 'CITIZEN');
  const made = await send('/api/complaints', c, 'POST', report({ status: 'RESOLVED', confirmations: '99', isDemo: '1' }));
  assert.equal(made.status, 201);
  const row = get('SELECT status, confirmations, is_demo FROM complaints WHERE id = ?', (await made.json()).id)!;
  assert.deepEqual({ ...row }, { status: 'PENDING', confirmations: 0, is_demo: 0 });
});

test('text that looks like SQL or HTML stays text', async () => {
  const before = get('SELECT COUNT(*) n FROM users')!.n;
  for (const q of ["' OR 1=1 --", "'; DROP TABLE users; --", '%', '\\', '" UNION SELECT password_hash FROM users --']) {
    const r = await send(`/api/complaints?q=${encodeURIComponent(q)}`);
    assert.equal(r.status, 200);
    assert.equal((await r.json()).total, 0, q);
  }
  assert.equal((await send(`/api/complaints?sort=${encodeURIComponent('id; DROP TABLE users')}`)).status, 400);
  assert.equal(get('SELECT COUNT(*) n FROM users')!.n, before);
  const title = '<img src=x onerror=alert(1)> on the road';
  const made = await (await send('/api/complaints', citizen, 'POST', report({ title }))).json();
  const read = await send(`/api/complaints/${made.ref}`);
  assert.match(read.headers.get('content-type')!, /application\/json/);
  assert.equal((await read.json()).title, title, 'returned as data. The page shows it as text');
});

test('the same officer form sent twice at once makes one account and no server error', async () => {
  const body = { name: 'Test Officer', email: 'twice@test.example', password: 'abcdefg1', departmentId: 1 };
  const codes = (await Promise.all([1, 2, 3].map(() => send('/api/admin/officers', admin, 'POST', body)))).map((r) => r.status).sort();
  assert.deepEqual(codes, [201, 409, 409]);
});

test('a site with the published demo password answers only this computer', () => {
  assert.equal(config.demoMode, true);
  assert.equal(config.host, '127.0.0.1');
});

test('files that are not photos are refused and nothing is left behind', async () => {
  const count = () => readdirSync(join(dir, 'uploads')).length;
  const n = count();
  const bad: [Buffer, string, string][] = [
    [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), 'a.svg', 'image/svg+xml'],
    [Buffer.from('<!doctype html><script>alert(1)</script>'), 'a.png', 'image/png'],
    [Buffer.from('#!/bin/sh\necho hello there'), '../../server.png', 'image/png'],
  ];
  for (const f of bad) assert.equal((await send('/api/complaints', citizen, 'POST', report({}, f))).status, 400, f[1]);
  assert.equal((await send('/api/complaints', citizen, 'POST', report({}, [Buffer.concat([PNG, Buffer.alloc(12 * 1024 * 1024)]), 'big.png', 'image/png']))).status, 400, 'too large');
  assert.equal(count(), n);
});

test('the database and the session secret cannot be downloaded', async () => {
  for (const p of ['/uploads/../app.db', '/uploads/..%2fapp.db', '/uploads/%2e%2e/.session-secret', '/uploads/..%5capp.db', '/data/app.db', '/.env', '/uploads/']) {
    const r = await send(p);
    const body = await r.text();
    assert.ok(!body.startsWith('SQLite format') && !body.includes(config.jwtSecret), p);
  }
});

test('private details are not public', async () => {
  const text = JSON.stringify(await (await send('/api/complaints/HS-1069')).json()) + JSON.stringify(await (await send('/api/complaints/map')).json());
  assert.doesNotMatch(text, /@demo\.example|password|token_version/);
  assert.doesNotMatch(JSON.stringify(await (await send('/api/admin/users', admin)).json()), /password|\$2[aby]\$/);
});

test('broken requests get a clear refusal, never a crash', async () => {
  const r = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":' });
  assert.equal(r.status, 400);
  assert.doesNotMatch(await r.text(), /node_modules|at .*\.ts/);
  for (const ref of ['HS-0', 'HS-99999999999999999999', 'abc', '%00', '-1']) assert.ok([400, 404].includes((await send(`/api/complaints/${ref}`)).status), ref);
  assert.equal((await send('/api/admin/users/NaN', admin, 'PATCH', { active: false })).status, 404);
});

test('the tutorial is remembered for one person, and only by the browser for shared demo accounts', async () => {
  const c = cookieOf(await signIn('sneaky@demo.example', 'abcdefg1'));
  const done = async (k: string) => (await (await send('/api/auth/me', k)).json()).user.tutorialDone;
  assert.equal(await done(c), false);
  assert.equal((await send('/api/auth/tutorial', c, 'POST', {})).status, 200);
  assert.equal(await done(c), true);
  await send('/api/auth/tutorial', citizen, 'POST', {});
  assert.equal(await done(citizen), false);
  assert.equal((await send('/api/auth/tutorial', '', 'POST', {})).status, 401);
});

test('departments and categories with only Urdu names can be added more than once', async () => {
  for (const name of ['باغات', 'ٹریفک']) assert.equal((await send('/api/admin/departments', admin, 'POST', { name })).status, 201, name);
});

test('demo accounts stop working when demo mode is switched off, and a real administrator is created', async () => {
  config.demoMode = false;
  try {
    assert.equal((await signIn('admin@demo.example')).status, 403);
    assert.equal((await send('/api/admin/users', admin)).status, 401, 'an open demo session ends too');
    process.env.ADMIN_EMAIL = 'real@demo.example';
    process.env.ADMIN_PASSWORD = 'a-real-password-1';
    ensureAdmin();
    ensureAdmin();
    assert.equal(get("SELECT COUNT(*) n FROM users WHERE role = 'ADMIN' AND is_demo = 0")!.n, 1);
    assert.equal((await signIn('real@demo.example', 'a-real-password-1')).status, 200);
  } finally {
    config.demoMode = true;
    run("UPDATE users SET active = 0 WHERE email = 'real@demo.example'");
  }
});

test('opening many accounts and guessing passwords are both slowed down', async () => {
  const seen: number[] = [];
  for (let i = 0; i < 18; i++) seen.push((await send('/api/auth/register', '', 'POST', { name: 'Many Accounts', email: `many${i}@demo.example`, password: 'abcdefg1' })).status);
  assert.ok(seen.includes(201) && seen.at(-1) === 429, seen.join(','));
  let last = 0;
  for (let i = 0; i < 25; i++) last = (await signIn('admin@demo.example', 'wrong-guess-1')).status;
  assert.equal(last, 429);
});
