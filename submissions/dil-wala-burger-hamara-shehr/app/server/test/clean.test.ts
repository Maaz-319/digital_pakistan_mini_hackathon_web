/** A new site has the lists it needs, one administrator, and nothing invented. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const src = resolve(fileURLToPath(import.meta.url), '../../src');
const dirs: string[] = [];
const fresh = () => { const d = mkdtempSync(join(tmpdir(), 'hamara-shehr-clean-')); dirs.push(d); return d; };
const script = (dir: string, code: string, env: Record<string, string> = {}) => {
  const url = (f: string) => JSON.stringify(pathToFileURL(join(src, f)).href);
  const r = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code.replace(/@(\w+)/g, (_, f) => url(`${f}.ts`))], { env: { ...process.env, DATA_DIR: dir, SAMPLE_DATA: 'false', DEMO_MODE: 'true', GEOCODER_URL: '', JWT_SECRET: '', ...env }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const look = (dir: string, sql: string) => { const d = new DatabaseSync(join(dir, 'app.db'), { readOnly: true }); try { return { ...d.prepare(sql).get() } as Record<string, number | string>; } finally { d.close(); } };
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

test('a clean start has one administrator, the lists, and no reports', () => {
  const dir = fresh();
  script(dir, 'const s = await import(@seed); s.seedClean();');
  assert.deepEqual(look(dir, 'SELECT COUNT(*) users, MIN(role) role, MIN(email) email FROM users'), { users: 1, role: 'ADMIN', email: 'admin@demo.example' });
  assert.deepEqual(look(dir, 'SELECT (SELECT COUNT(*) FROM complaints) reports, (SELECT COUNT(*) FROM events) events, (SELECT COUNT(*) FROM notifications) notes, (SELECT COUNT(*) FROM departments) departments, (SELECT COUNT(*) FROM categories) categories, (SELECT COUNT(*) FROM areas) areas'), { reports: 0, events: 0, notes: 0, departments: 6, categories: 7, areas: 31 });
});

test('an earlier database with sample reports is moved aside whole, and old sessions end', () => {
  const dir = fresh();
  script(dir, 'const s = await import(@seed); s.seed();', { SAMPLE_DATA: 'true' });
  const reports = look(dir, 'SELECT COUNT(*) n FROM complaints').n;
  const key = readFileSync(join(dir, '.session-secret'), 'utf8');
  writeFileSync(join(dir, 'uploads', 'mine.jpg'), 'photo');
  // With samples on, nothing moves.
  script(dir, 'const a = await import(@archive); if (a.archiveSamples()) process.exit(3);', { SAMPLE_DATA: 'true' });
  script(dir, 'const a = await import(@archive); if (!a.archiveSamples()) process.exit(3); if (a.archiveSamples()) process.exit(4);');
  const old = readdirSync(dir).find((f) => f.startsWith('archive-'))!;
  assert.equal(look(join(dir, old), 'SELECT COUNT(*) n FROM complaints').n, reports);
  assert.equal(readFileSync(join(dir, old, 'uploads', 'mine.jpg'), 'utf8'), 'photo');
  assert.equal(existsSync(join(dir, 'app.db')), false);
  assert.notEqual(readFileSync(join(dir, '.session-secret'), 'utf8'), key);
});

test('a database without sample reports is never moved', () => {
  const dir = fresh();
  script(dir, 'const s = await import(@seed); s.seedClean();');
  script(dir, 'const a = await import(@archive); if (a.archiveSamples()) process.exit(3);');
  assert.equal(existsSync(join(dir, 'app.db')), true);
});

test('samples are added beside the accounts people made, and every sample is labelled', () => {
  const dir = fresh();
  script(dir, "const s = await import(@seed); s.seedClean(); const d = await import(@db); d.insert('users', { name: 'Real Person', email: 'me' + String.fromCharCode(64) + 'test.example', password_hash: 'x', role: 'CITIZEN', created_at: 1, last_active_at: 1 }); s.seed();", { SAMPLE_DATA: 'true' });
  const n = look(dir, "SELECT (SELECT COUNT(*) FROM users WHERE email = 'me@test.example') mine, (SELECT COUNT(*) FROM users WHERE role = 'ADMIN') admins, (SELECT COUNT(*) FROM complaints) reports, (SELECT COUNT(*) FROM complaints WHERE is_demo = 0) unlabelled, (SELECT MIN(id) FROM complaints) first, (SELECT COUNT(*) - COUNT(DISTINCT name) FROM users) sameName");
  assert.deepEqual(n, { mine: 1, admins: 1, reports: 119, unlabelled: 0, first: 1001, sameName: 0 });
});

test('every sample photo exists in both sizes', () => {
  const dir = fresh();
  script(dir, 'const s = await import(@seed); s.seed();', { SAMPLE_DATA: 'true' });
  const d = new DatabaseSync(join(dir, 'app.db'), { readOnly: true });
  const urls = d.prepare('SELECT DISTINCT url FROM evidence').all().map((e) => String(e.url));
  d.close();
  assert.ok(urls.length > 25);
  for (const u of urls) for (const f of [u, u.replace('.webp', '-sm.webp')]) assert.ok(existsSync(join(src, '../../client/public', f)), f);
});
