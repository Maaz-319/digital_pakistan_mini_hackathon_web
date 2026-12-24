import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
try {
  process.loadEnvFile(resolve(ROOT, '.env'));
} catch {
  // .env is optional: every setting below has a safe default.
}

const env = process.env;
export const DATA_DIR = resolve(ROOT, env.DATA_DIR || 'data');
export const UPLOAD_DIR = resolve(DATA_DIR, 'uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });

/** Without JWT_SECRET we generate one and keep it in the git-ignored data folder, so no secret is ever in source code. */
function secret(): string {
  if (env.JWT_SECRET) {
    if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters long.');
    return env.JWT_SECRET;
  }
  const file = resolve(DATA_DIR, '.session-secret');
  if (!existsSync(file)) writeFileSync(file, randomBytes(48).toString('hex'), { mode: 0o600 });
  return readFileSync(file, 'utf8').trim();
}

export const config = {
  port: Number(env.PORT || 4000),
  /** The demo administrator's password is published, so a demo site answers only this computer unless LISTEN_HOST says otherwise. */
  host: env.LISTEN_HOST || (env.DEMO_MODE !== 'false' ? '127.0.0.1' : undefined),
  isProd: env.NODE_ENV === 'production',
  secureCookie: env.COOKIE_SECURE === 'true',
  trustProxy: Number(env.TRUST_PROXY || 0),
  demoMode: env.DEMO_MODE !== 'false',
  /** Fictional, labelled reports and people. With SAMPLE_DATA=false the first start creates only the administrator. */
  sampleData: env.DEMO_MODE !== 'false' && env.SAMPLE_DATA !== 'false',
  jwtSecret: secret(),
  geocoderUrl: env.GEOCODER_URL ?? 'https://nominatim.openstreetmap.org',
  geocoderAgent: env.GEOCODER_USER_AGENT || 'civic-report-prototype/1.0',
  dbFile: resolve(DATA_DIR, 'app.db'),
};

/** A new database numbers its users from 1 again, so cookies from the old one must stop working. */
export function renewSessions() {
  rmSync(resolve(DATA_DIR, '.session-secret'), { force: true });
  config.jwtSecret = secret();
}
