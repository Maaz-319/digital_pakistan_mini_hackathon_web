'use strict';

/**
 * Shared harness for integration tests.
 *
 * IMPORTANT: this file must be required before anything from `server/` so the
 * test database URL is in place when config loads. Tests refuse to run against
 * a database whose name does not end in `_test`.
 */

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'error';
process.env.RESEARCH_WORKER_ENABLED = 'false';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || 'postgres://hisaabhub:hisaabhub@localhost:5432/hisaabhub_test';
process.env.APP_ORIGIN = 'http://127.0.0.1';

if (!/_test(\?|$)/.test(process.env.DATABASE_URL)) {
  throw new Error(`Refusing to run tests against non-test database: ${process.env.DATABASE_URL}`);
}

const app = require('../../server/app');
const { pool } = require('../../server/db/pool');

const BUSINESS_TABLES = [
  'users',
  'research_sources',
  'mandi_prices',
  'mandi_markets',
  'investment_opportunities',
  'opportunity_locations',
  'opportunity_evidence',
  'opportunity_financial_estimates',
  'verification_records',
  'opportunity_versions',
  'agricultural_projects',
  'research_jobs',
  'collected_articles',
  'search_queries',
  'research_coverage_logs',
  'admin_settings',
];

async function resetDatabase() {
  await pool.query(
    `TRUNCATE TABLE ${BUSINESS_TABLES.join(', ')} RESTART IDENTITY CASCADE`
  );
}

async function startServer() {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    server,
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

class TestClient {
  constructor(base) {
    this.base = base;
    this.cookie = '';
    this.csrf = null;
  }

  async request(method, path, body, { csrf = true } = {}) {
    const headers = { Accept: 'application/json' };
    if (this.cookie) headers.Cookie = this.cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (csrf && this.csrf && !['GET', 'HEAD'].includes(method)) {
      headers['X-CSRF-Token'] = this.csrf;
    }
    const response = await fetch(`${this.base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
    if (setCookies.length) {
      this.cookie = setCookies.map((cookie) => cookie.split(';')[0]).join('; ');
    }
    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    return { status: response.status, data };
  }

  get(path) {
    return this.request('GET', path);
  }

  post(path, body, options) {
    return this.request('POST', path, body ?? {}, options);
  }

  patch(path, body, options) {
    return this.request('PATCH', path, body ?? {}, options);
  }

  put(path, body, options) {
    return this.request('PUT', path, body ?? {}, options);
  }

  del(path, options) {
    return this.request('DELETE', path, undefined, options);
  }

  async register({ email, password, displayName }) {
    const result = await this.post('/api/auth/register', { email, password, displayName });
    if (result.data && result.data.csrfToken) this.csrf = result.data.csrfToken;
    return result;
  }

  async login(email, password) {
    const result = await this.post('/api/auth/login', { email, password });
    if (result.data && result.data.csrfToken) this.csrf = result.data.csrfToken;
    return result;
  }
}

module.exports = {
  BUSINESS_TABLES,
  pool,
  resetDatabase,
  startServer,
  TestClient,
};
