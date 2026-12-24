'use strict';

const { query } = require('../db/pool');
const { notFound, conflict } = require('../lib/errors');

async function listProvinces() {
  const { rows } = await query('SELECT id, code, name, name_ur FROM provinces ORDER BY name');
  return rows;
}

async function listDistricts(provinceId) {
  if (!provinceId) throw notFound('Province not found.');
  const { rows } = await query(
    `SELECT d.id, d.province_id, d.name, d.name_ur
       FROM districts d
      WHERE d.province_id = $1
      ORDER BY d.name`,
    [provinceId]
  );
  if (rows.length === 0) {
    const province = await query('SELECT 1 FROM provinces WHERE id = $1', [provinceId]);
    if (province.rowCount === 0) throw notFound('Province not found.');
  }
  return rows;
}

async function listTehsils(districtId) {
  if (!districtId) throw notFound('District not found.');
  const { rows } = await query(
    `SELECT t.id, t.district_id, t.name, t.name_ur
       FROM tehsils t
      WHERE t.district_id = $1
      ORDER BY t.name`,
    [districtId]
  );
  if (rows.length === 0) {
    const district = await query('SELECT 1 FROM districts WHERE id = $1', [districtId]);
    if (district.rowCount === 0) throw notFound('District not found.');
  }
  return rows;
}

/**
 * Normalizes and verifies a province/district/tehsil combination.
 * Missing higher levels are derived from the deepest provided id.
 */
async function resolveLocation({ provinceId, districtId, tehsilId } = {}) {
  if (tehsilId) {
    const { rows } = await query(
      `SELECT t.id AS tehsil_id, t.name AS tehsil_name,
              d.id AS district_id, d.name AS district_name,
              p.id AS province_id, p.name AS province_name
         FROM tehsils t
         JOIN districts d ON d.id = t.district_id
         JOIN provinces p ON p.id = d.province_id
        WHERE t.id = $1`,
      [tehsilId]
    );
    if (rows.length === 0) throw notFound('Tehsil not found.');
    const row = rows[0];
    if (districtId && Number(districtId) !== Number(row.district_id)) {
      throw conflict('The selected tehsil does not belong to the selected district.');
    }
    if (provinceId && Number(provinceId) !== Number(row.province_id)) {
      throw conflict('The selected tehsil does not belong to the selected province.');
    }
    return row;
  }

  if (districtId) {
    const { rows } = await query(
      `SELECT d.id AS district_id, d.name AS district_name,
              p.id AS province_id, p.name AS province_name
         FROM districts d
         JOIN provinces p ON p.id = d.province_id
        WHERE d.id = $1`,
      [districtId]
    );
    if (rows.length === 0) throw notFound('District not found.');
    const row = rows[0];
    if (provinceId && Number(provinceId) !== Number(row.province_id)) {
      throw conflict('The selected district does not belong to the selected province.');
    }
    return { ...row, tehsil_id: null, tehsil_name: null };
  }

  if (provinceId) {
    const { rows } = await query('SELECT id AS province_id, name AS province_name FROM provinces WHERE id = $1', [
      provinceId,
    ]);
    if (rows.length === 0) throw notFound('Province not found.');
    return { ...rows[0], district_id: null, district_name: null, tehsil_id: null, tehsil_name: null };
  }

  return {
    province_id: null,
    province_name: null,
    district_id: null,
    district_name: null,
    tehsil_id: null,
    tehsil_name: null,
  };
}

module.exports = { listProvinces, listDistricts, listTehsils, resolveLocation };
