'use strict';

const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

function bool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function int(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const appOrigin = (process.env.APP_ORIGIN || 'http://localhost:3000').replace(/\/+$/, '');

const config = {
  env: process.env.NODE_ENV || 'development',
  port: int(process.env.PORT, 3000),
  appOrigin,
  trustProxy: bool(process.env.TRUST_PROXY, false),
  logLevel: process.env.LOG_LEVEL || 'info',
  timezone: process.env.APP_TIMEZONE || 'Asia/Karachi',

  databaseUrl: process.env.DATABASE_URL || null,
  pg: {
    host: process.env.PGHOST || 'localhost',
    port: int(process.env.PGPORT, 5432),
    database: process.env.PGDATABASE || 'hisaabhub',
    user: process.env.PGUSER || 'hisaabhub',
    password: process.env.PGPASSWORD || '',
  },
  pgssl: bool(process.env.PGSSL, false),
  pgPoolMax: int(process.env.PGPOOL_MAX, 10),

  session: {
    cookieName: process.env.SESSION_COOKIE_NAME || 'hh_session',
    ttlDays: int(process.env.SESSION_TTL_DAYS, 30),
    secure: bool(process.env.COOKIE_SECURE, appOrigin.startsWith('https://')),
  },

  research: {
    workerEnabled: bool(process.env.RESEARCH_WORKER_ENABLED, true),
    intervalHours: int(process.env.RESEARCH_INTERVAL_HOURS, 12),
    runOnStart: bool(process.env.RESEARCH_RUN_ON_START, false),
    fetchTimeoutMs: int(process.env.RESEARCH_FETCH_TIMEOUT_MS, 20000),
    fetchRetries: int(process.env.RESEARCH_FETCH_RETRIES, 2),
    userAgent:
      process.env.RESEARCH_USER_AGENT ||
      'HisaabHub/1.0 (agricultural research; +https://localhost)',
    searchProvider: (process.env.SEARCH_PROVIDER || '').toLowerCase(),
    searchApiKey: process.env.SEARCH_API_KEY || '',
    searchEndpoint: process.env.SEARCH_API_ENDPOINT || '',
    maxQueriesPerCycle: int(process.env.RESEARCH_MAX_QUERIES, 20),
  },

  mandi: {
    staleAfterHours: int(process.env.MANDI_STALE_AFTER_HOURS, 72),
  },
};

config.isProduction = config.env === 'production';
config.isTest = config.env === 'test';

/**
 * Returns human-readable configuration gaps. Used by System Status; never
 * returns secret values.
 */
config.missingConfiguration = function missingConfiguration() {
  const missing = [];
  if (!config.databaseUrl && !process.env.PGHOST) {
    missing.push('Database connection (DATABASE_URL or PGHOST/PGDATABASE/PGUSER)');
  }
  if (!config.research.searchProvider || !config.research.searchApiKey) {
    missing.push('Search provider (SEARCH_PROVIDER + SEARCH_API_KEY)');
  }
  if (config.isProduction && !config.session.secure) {
    missing.push('COOKIE_SECURE=true (required for HTTPS production)');
  }
  return missing;
};

module.exports = config;
