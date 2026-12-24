'use strict';

/**
 * Seeds *configuration* reference data only:
 *   - research topic categories (not opportunities)
 *
 * It never creates users, farms, transactions, prices or opportunities.
 * Usage: npm run db:seed-config
 */

const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

const CATEGORIES_FILE = path.join(__dirname, '..', 'data', 'config', 'opportunity-categories.json');

function connectionConfig() {
  if (process.env.DATABASE_URL) {
    return { connectionString: process.env.DATABASE_URL };
  }
  return {
    host: process.env.PGHOST || 'localhost',
    port: Number(process.env.PGPORT || 5432),
    database: process.env.PGDATABASE || 'hisaabhub',
    user: process.env.PGUSER || 'hisaabhub',
    password: process.env.PGPASSWORD || '',
  };
}

async function main() {
  const categories = JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf8'));
  const client = new Client(connectionConfig());
  await client.connect();
  try {
    let inserted = 0;
    for (const category of categories) {
      const result = await client.query(
        `INSERT INTO opportunity_categories (slug, name, group_name, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (slug) DO UPDATE
           SET name = EXCLUDED.name,
               group_name = EXCLUDED.group_name,
               description = EXCLUDED.description
         RETURNING (xmax = 0) AS was_insert`,
        [category.slug, category.name, category.groupName, category.description || null]
      );
      if (result.rows[0].was_insert) inserted += 1;
    }
    console.log(
      `Configuration categories ready: ${categories.length} total, ${inserted} newly inserted. ` +
        'No business data was created.'
    );
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
