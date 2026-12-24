'use strict';

/**
 * Imports Pakistan's province/district/tehsil reference data into PostgreSQL.
 *
 * Default input is the bundled snapshot:
 *   data/geography/raw/open-admin-data-pk.json
 * which is derived from OCHA COD-AB (HDX) and distributed by Open Admin Data
 * under CC BY 4.0. See data/geography/SOURCE.md.
 *
 * Usage:
 *   npm run geo:import
 *   npm run geo:import -- --file path/to/other-dataset.json
 *
 * The importer only upserts reference rows. It never deletes geography, so
 * existing farm/location links are preserved.
 */

const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

const DEFAULT_FILE = path.join(__dirname, '..', 'data', 'geography', 'raw', 'open-admin-data-pk.json');

const PROVINCE_CODES = new Map([
  ['azad kashmir', 'AJK'],
  ['azad jammu and kashmir', 'AJK'],
  ['balochistan', 'BL'],
  ['gilgit-baltistan', 'GB'],
  ['gilgit baltistan', 'GB'],
  ['islamabad', 'ICT'],
  ['islamabad capital territory', 'ICT'],
  ['khyber pakhtunkhwa', 'KP'],
  ['punjab', 'PB'],
  ['sindh', 'SD'],
]);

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

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function provinceCode(record) {
  const name = String(record.name_en || '').toLowerCase();
  return PROVINCE_CODES.get(name) || String(record.id).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

async function main() {
  const file = argValue('--file') || DEFAULT_FILE;
  if (!fs.existsSync(file)) {
    throw new Error(`Geography file not found: ${file}`);
  }

  const payload = JSON.parse(fs.readFileSync(file, 'utf8'));
  const data = payload.data || payload;
  const provinces = data.province || [];
  const districts = data.district || [];
  const tehsils = data.tehsil || [];

  if (!Array.isArray(provinces) || provinces.length === 0) {
    throw new Error('The dataset has no province records. Expected { data: { province, district, tehsil } }.');
  }

  const client = new Client(connectionConfig());
  await client.connect();
  const stats = { provinces: 0, districts: 0, tehsils: 0 };

  try {
    await client.query('BEGIN');

    const provinceIdMap = new Map();
    for (const record of provinces) {
      const code = provinceCode(record);
      const result = await client.query(
        `INSERT INTO provinces (code, name, name_ur)
         VALUES ($1, $2, $3)
         ON CONFLICT (code) DO UPDATE
           SET name = EXCLUDED.name,
               name_ur = COALESCE(EXCLUDED.name_ur, provinces.name_ur)
         RETURNING id`,
        [code, record.name_en, record.name_local || null]
      );
      provinceIdMap.set(record.id, result.rows[0].id);
      stats.provinces += 1;
    }

    const districtIdMap = new Map();
    for (const record of districts) {
      const provinceId = provinceIdMap.get(record.parent_id);
      if (!provinceId) continue;
      const result = await client.query(
        `INSERT INTO districts (province_id, code, name, name_ur)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (province_id, name) DO UPDATE
           SET code = COALESCE(EXCLUDED.code, districts.code),
               name_ur = COALESCE(EXCLUDED.name_ur, districts.name_ur)
         RETURNING id`,
        [provinceId, record.id || null, record.name_en, record.name_local || null]
      );
      districtIdMap.set(record.id, result.rows[0].id);
      stats.districts += 1;
    }

    for (const record of tehsils) {
      const districtId = districtIdMap.get(record.parent_id);
      if (!districtId) continue;
      await client.query(
        `INSERT INTO tehsils (district_id, code, name, name_ur)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (district_id, name) DO UPDATE
           SET code = COALESCE(EXCLUDED.code, tehsils.code),
               name_ur = COALESCE(EXCLUDED.name_ur, tehsils.name_ur)`,
        [districtId, record.id || null, record.name_en, record.name_local || null]
      );
      stats.tehsils += 1;
    }

    const source = payload.meta && payload.meta.source ? payload.meta.source : {};
    await client.query(
      `INSERT INTO reference_data_imports (dataset, source_name, source_url, license, stats)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        'pakistan-administrative-divisions',
        source.name || 'Open Admin Data (derived from OCHA COD-AB)',
        source.url || 'https://data.humdata.org/dataset/cod-ab-pak',
        source.license || 'CC BY 4.0',
        JSON.stringify(stats),
      ]
    );

    await client.query('COMMIT');
    console.log(
      `Geography imported: ${stats.provinces} provinces, ${stats.districts} districts, ${stats.tehsils} tehsils.`
    );
    console.log('Existing geography was preserved (upsert only, no deletions).');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
