'use strict';

/**
 * Creates the first administrator account.
 *
 *   npm run admin:create -- --email admin@example.com --password "..." --name "Admin"
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... npm run admin:create
 *
 * Use --promote to grant admin to an existing account (never happens silently).
 */

const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { hashPassword, validatePasswordPolicy } = require('../server/lib/passwords');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

function arg(flag) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function connectionConfig() {
  if (process.env.DATABASE_URL) return { connectionString: process.env.DATABASE_URL };
  return {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'hisaabhub',
    user: process.env.PGUSER || 'hisaabhub',
    password: process.env.PGPASSWORD || '',
  };
}

async function main() {
  const email = (arg('--email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = arg('--password') || process.env.ADMIN_PASSWORD || '';
  const name = (arg('--name') || process.env.ADMIN_NAME || 'Administrator').trim();
  const promote = process.argv.includes('--promote');

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('A valid --email (or ADMIN_EMAIL) is required.');
  }
  if (!password) {
    throw new Error('A --password (or ADMIN_PASSWORD) is required.');
  }
  const policy = validatePasswordPolicy(password);
  if (policy) throw new Error(policy);

  const client = new Client(connectionConfig());
  await client.connect();
  try {
    const existing = await client.query('SELECT id, role FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      if (!promote) {
        throw new Error(
          `User ${email} already exists (role: ${existing.rows[0].role}). ` +
            'Use --promote to make this account an administrator.'
        );
      }
      await client.query("UPDATE users SET role = 'admin' WHERE id = $1", [existing.rows[0].id]);
      console.log(`Promoted existing account ${email} to administrator.`);
      return;
    }

    const hash = await hashPassword(password);
    await client.query(
      `INSERT INTO users (email, password_hash, display_name, role)
       VALUES ($1, $2, $3, 'admin')`,
      [email, hash, name.slice(0, 80)]
    );
    console.log(`Administrator created: ${email}`);
    console.log('Sign in at the app and open System Status to configure sources.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
