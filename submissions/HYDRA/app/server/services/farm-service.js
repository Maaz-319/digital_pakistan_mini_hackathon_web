'use strict';

const { query, withTransaction } = require('../db/pool');
const { notFound, conflict } = require('../lib/errors');
const geo = require('./geo-service');

// ---------------------------------------------------------------------------
// Farms
// ---------------------------------------------------------------------------

async function listFarms(userId) {
  const { rows } = await query(
    `SELECT f.id, f.name, f.village, f.total_area_acres, f.notes, f.is_archived, f.created_at,
            f.province_id, p.name AS province_name,
            f.district_id, d.name AS district_name,
            f.tehsil_id, t.name AS tehsil_name,
            (SELECT count(*)::int FROM crops c WHERE c.farm_id = f.id) AS crop_count,
            (SELECT COALESCE(SUM(lr.area_acres), 0)::numeric(12,2)
               FROM land_records lr WHERE lr.farm_id = f.id) AS land_area_acres
       FROM farms f
       LEFT JOIN provinces p ON p.id = f.province_id
       LEFT JOIN districts d ON d.id = f.district_id
       LEFT JOIN tehsils t ON t.id = f.tehsil_id
      WHERE f.user_id = $1
      ORDER BY f.is_archived, f.created_at DESC`,
    [userId]
  );
  return rows;
}

async function getFarm(userId, farmId) {
  const { rows } = await query(
    `SELECT f.*, p.name AS province_name, d.name AS district_name, t.name AS tehsil_name
       FROM farms f
       LEFT JOIN provinces p ON p.id = f.province_id
       LEFT JOIN districts d ON d.id = f.district_id
       LEFT JOIN tehsils t ON t.id = f.tehsil_id
      WHERE f.id = $1 AND f.user_id = $2`,
    [farmId, userId]
  );
  if (rows.length === 0) throw notFound('Farm not found.');
  return rows[0];
}

async function createFarm(userId, input) {
  const location = await geo.resolveLocation({
    provinceId: input.provinceId,
    districtId: input.districtId,
    tehsilId: input.tehsilId,
  });
  const { rows } = await query(
    `INSERT INTO farms (user_id, name, province_id, district_id, tehsil_id, village, total_area_acres, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      userId,
      input.name,
      location.province_id,
      location.district_id,
      location.tehsil_id,
      input.village || null,
      input.totalAreaAcres || null,
      input.notes || null,
    ]
  );
  return rows[0];
}

async function updateFarm(userId, farmId, input) {
  return withTransaction(async (client) => {
    const existing = await client.query('SELECT * FROM farms WHERE id = $1 AND user_id = $2', [farmId, userId]);
    if (existing.rows.length === 0) throw notFound('Farm not found.');
    const current = existing.rows[0];

    let provinceId = current.province_id;
    let districtId = current.district_id;
    let tehsilId = current.tehsil_id;
    if (input.provinceId !== undefined || input.districtId !== undefined || input.tehsilId !== undefined) {
      const location = await geo.resolveLocation({
        provinceId: input.provinceId !== undefined ? input.provinceId : current.province_id,
        districtId: input.districtId !== undefined ? input.districtId : current.district_id,
        tehsilId: input.tehsilId !== undefined ? input.tehsilId : current.tehsil_id,
      });
      provinceId = location.province_id;
      districtId = location.district_id;
      tehsilId = location.tehsil_id;
    }

    const { rows } = await client.query(
      `UPDATE farms
          SET name = COALESCE($3, name),
              province_id = $4,
              district_id = $5,
              tehsil_id = $6,
              village = NULLIF(COALESCE($7, village), ''),
              total_area_acres = COALESCE($8, total_area_acres),
              notes = NULLIF(COALESCE($9, notes), ''),
              is_archived = COALESCE($10, is_archived)
        WHERE id = $1 AND user_id = $2
        RETURNING *`,
      [
        farmId,
        userId,
        input.name ?? null,
        provinceId,
        districtId,
        tehsilId,
        input.village ?? null,
        input.totalAreaAcres ?? null,
        input.notes ?? null,
        input.isArchived ?? null,
      ]
    );
    return rows[0];
  });
}

async function deleteFarm(userId, farmId) {
  const crops = await query('SELECT count(*)::int AS count FROM crops WHERE farm_id = $1 AND user_id = $2', [
    farmId,
    userId,
  ]);
  if (crops.rows[0].count > 0) {
    throw conflict('This farm has crop records. Archive it instead of deleting it.');
  }
  const result = await query('DELETE FROM farms WHERE id = $1 AND user_id = $2', [farmId, userId]);
  if (result.rowCount === 0) throw notFound('Farm not found.');
}

// ---------------------------------------------------------------------------
// Land records
// ---------------------------------------------------------------------------

async function listLandRecords(userId, farmId) {
  await getFarm(userId, farmId);
  const { rows } = await query(
    `SELECT id, farm_id, khasra_number, area_acres, ownership, lease_amount,
            lease_start, lease_end, notes, created_at
       FROM land_records
      WHERE farm_id = $1 AND user_id = $2
      ORDER BY created_at DESC`,
    [farmId, userId]
  );
  return rows;
}

async function createLandRecord(userId, farmId, input) {
  await getFarm(userId, farmId);
  const { rows } = await query(
    `INSERT INTO land_records
       (farm_id, user_id, khasra_number, area_acres, ownership, lease_amount, lease_start, lease_end, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      farmId,
      userId,
      input.khasraNumber || null,
      input.areaAcres,
      input.ownership || 'owned',
      input.leaseAmount || null,
      input.leaseStart || null,
      input.leaseEnd || null,
      input.notes || null,
    ]
  );
  return rows[0];
}

async function deleteLandRecord(userId, landRecordId) {
  const result = await query('DELETE FROM land_records WHERE id = $1 AND user_id = $2', [
    landRecordId,
    userId,
  ]);
  if (result.rowCount === 0) throw notFound('Land record not found.');
}

// ---------------------------------------------------------------------------
// Crops
// ---------------------------------------------------------------------------

async function listCrops(userId, filters = {}) {
  const conditions = ['c.user_id = $1'];
  const params = [userId];
  if (filters.farmId) {
    params.push(filters.farmId);
    conditions.push(`c.farm_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    conditions.push(`c.status = $${params.length}`);
  }
  if (filters.season) {
    params.push(filters.season);
    conditions.push(`c.season = $${params.length}`);
  }

  const { rows } = await query(
    `SELECT c.*, f.name AS farm_name,
            COALESCE((SELECT SUM(e.amount) FROM crop_expenses e WHERE e.crop_id = c.id), 0)::numeric(14,2) AS total_expenses,
            COALESCE((SELECT SUM(s.total_amount) FROM crop_sales s WHERE s.crop_id = c.id), 0)::numeric(14,2) AS total_sales,
            COALESCE((SELECT SUM(p.amount) FROM crop_payments p
                       JOIN crop_sales s2 ON s2.id = p.sale_id WHERE s2.crop_id = c.id), 0)::numeric(14,2) AS received_payments
       FROM crops c
       JOIN farms f ON f.id = c.farm_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY c.sown_on DESC NULLS LAST, c.created_at DESC`,
    params
  );
  return rows;
}

async function getCrop(userId, cropId) {
  const { rows } = await query(
    `SELECT c.*, f.name AS farm_name FROM crops c
       JOIN farms f ON f.id = c.farm_id
      WHERE c.id = $1 AND c.user_id = $2`,
    [cropId, userId]
  );
  if (rows.length === 0) throw notFound('Crop not found.');
  return rows[0];
}

async function createCrop(userId, input) {
  await getFarm(userId, input.farmId);
  const { rows } = await query(
    `INSERT INTO crops
       (user_id, farm_id, name, variety, season, sown_on, harvested_on, area_acres,
        expected_yield, actual_yield, yield_unit, status, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     RETURNING *`,
    [
      userId,
      input.farmId,
      input.name,
      input.variety || null,
      input.season || 'other',
      input.sownOn || null,
      input.harvestedOn || null,
      input.areaAcres || null,
      input.expectedYield ?? null,
      input.actualYield ?? null,
      input.yieldUnit || null,
      input.status || 'planned',
      input.notes || null,
    ]
  );
  return rows[0];
}

async function updateCrop(userId, cropId, input) {
  const { rows } = await query(
    `UPDATE crops
        SET name = COALESCE($3, name),
            variety = NULLIF(COALESCE($4, variety), ''),
            season = COALESCE($5, season),
            sown_on = COALESCE($6, sown_on),
            harvested_on = COALESCE($7, harvested_on),
            area_acres = COALESCE($8, area_acres),
            expected_yield = COALESCE($9, expected_yield),
            actual_yield = COALESCE($10, actual_yield),
            yield_unit = NULLIF(COALESCE($11, yield_unit), ''),
            status = COALESCE($12, status),
            notes = NULLIF(COALESCE($13, notes), '')
      WHERE id = $1 AND user_id = $2
      RETURNING *`,
    [
      cropId,
      userId,
      input.name ?? null,
      input.variety ?? null,
      input.season ?? null,
      input.sownOn ?? null,
      input.harvestedOn ?? null,
      input.areaAcres ?? null,
      input.expectedYield ?? null,
      input.actualYield ?? null,
      input.yieldUnit ?? null,
      input.status ?? null,
      input.notes ?? null,
    ]
  );
  if (rows.length === 0) throw notFound('Crop not found.');
  return rows[0];
}

async function deleteCrop(userId, cropId) {
  const result = await query('DELETE FROM crops WHERE id = $1 AND user_id = $2', [cropId, userId]);
  if (result.rowCount === 0) throw notFound('Crop not found.');
}

// ---------------------------------------------------------------------------
// Crop expenses
// ---------------------------------------------------------------------------

async function listCropExpenses(userId, cropId) {
  await getCrop(userId, cropId);
  const { rows } = await query(
    `SELECT id, crop_id, category, amount, incurred_on, description, vendor, receipt_ref, created_at
       FROM crop_expenses WHERE crop_id = $1 AND user_id = $2
      ORDER BY incurred_on DESC, id DESC`,
    [cropId, userId]
  );
  return rows;
}

async function createCropExpense(userId, cropId, input) {
  await getCrop(userId, cropId);
  const { rows } = await query(
    `INSERT INTO crop_expenses (user_id, crop_id, category, amount, incurred_on, description, vendor, receipt_ref)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING *`,
    [
      userId,
      cropId,
      input.category,
      input.amount,
      input.incurredOn,
      input.description || null,
      input.vendor || null,
      input.receiptRef || null,
    ]
  );
  return rows[0];
}

async function deleteCropExpense(userId, expenseId) {
  const result = await query('DELETE FROM crop_expenses WHERE id = $1 AND user_id = $2', [expenseId, userId]);
  if (result.rowCount === 0) throw notFound('Expense not found.');
}

// ---------------------------------------------------------------------------
// Crop sales and payments
// ---------------------------------------------------------------------------

async function listCropSales(userId, cropId) {
  await getCrop(userId, cropId);
  const { rows } = await query(
    `SELECT s.*,
            COALESCE((SELECT SUM(p.amount) FROM crop_payments p WHERE p.sale_id = s.id), 0)::numeric(14,2) AS received,
            (s.total_amount - COALESCE((SELECT SUM(p.amount) FROM crop_payments p WHERE p.sale_id = s.id), 0))::numeric(14,2) AS outstanding
       FROM crop_sales s
      WHERE s.crop_id = $1 AND s.user_id = $2
      ORDER BY s.sold_on DESC, s.id DESC`,
    [cropId, userId]
  );
  return rows;
}

async function createCropSale(userId, cropId, input) {
  await getCrop(userId, cropId);
  const { rows } = await query(
    `INSERT INTO crop_sales (user_id, crop_id, buyer_name, quantity, unit, unit_price, total_amount, sold_on, notes)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     RETURNING *`,
    [
      userId,
      cropId,
      input.buyerName || null,
      input.quantity,
      input.unit || 'kg',
      input.unitPrice || null,
      input.totalAmount,
      input.soldOn,
      input.notes || null,
    ]
  );
  return rows[0];
}

async function deleteCropSale(userId, saleId) {
  const result = await query('DELETE FROM crop_sales WHERE id = $1 AND user_id = $2', [saleId, userId]);
  if (result.rowCount === 0) throw notFound('Sale not found.');
}

async function listSalePayments(userId, saleId) {
  const sale = await query('SELECT id FROM crop_sales WHERE id = $1 AND user_id = $2', [saleId, userId]);
  if (sale.rowCount === 0) throw notFound('Sale not found.');
  const { rows } = await query(
    `SELECT id, sale_id, amount, received_on, method, reference, notes, created_at
       FROM crop_payments WHERE sale_id = $1 AND user_id = $2
      ORDER BY received_on DESC, id DESC`,
    [saleId, userId]
  );
  return rows;
}

async function createSalePayment(userId, saleId, input) {
  return withTransaction(async (client) => {
    const sale = await client.query(
      'SELECT id, total_amount FROM crop_sales WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [saleId, userId]
    );
    if (sale.rows.length === 0) throw notFound('Sale not found.');

    const paid = await client.query(
      'SELECT COALESCE(SUM(amount), 0)::numeric(14,2) AS paid FROM crop_payments WHERE sale_id = $1',
      [saleId]
    );
    const outstanding = Number(sale.rows[0].total_amount) - Number(paid.rows[0].paid);
    if (Number(input.amount) > outstanding) {
      throw conflict(`Payment exceeds the outstanding balance of ${outstanding.toFixed(2)}.`, {
        outstanding: outstanding.toFixed(2),
      });
    }

    const { rows } = await client.query(
      `INSERT INTO crop_payments (user_id, sale_id, amount, received_on, method, reference, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [
        userId,
        saleId,
        input.amount,
        input.receivedOn,
        input.method || null,
        input.reference || null,
        input.notes || null,
      ]
    );
    return rows[0];
  });
}

async function deleteSalePayment(userId, paymentId) {
  const result = await query('DELETE FROM crop_payments WHERE id = $1 AND user_id = $2', [paymentId, userId]);
  if (result.rowCount === 0) throw notFound('Payment not found.');
}

// ---------------------------------------------------------------------------
// Summaries
// ---------------------------------------------------------------------------

async function cropFinancials(userId, cropId) {
  await getCrop(userId, cropId);
  const { rows } = await query(
    `SELECT
        COALESCE((SELECT SUM(amount) FROM crop_expenses WHERE crop_id = $1 AND user_id = $2), 0)::numeric(14,2) AS expenses,
        COALESCE((SELECT SUM(total_amount) FROM crop_sales WHERE crop_id = $1 AND user_id = $2), 0)::numeric(14,2) AS sales,
        COALESCE((SELECT SUM(p.amount) FROM crop_payments p
                    JOIN crop_sales s ON s.id = p.sale_id
                   WHERE s.crop_id = $1 AND p.user_id = $2), 0)::numeric(14,2) AS received`,
    [cropId, userId]
  );
  const row = rows[0];
  const expenses = Number(row.expenses);
  const sales = Number(row.sales);
  const received = Number(row.received);
  return {
    cropId: String(cropId),
    expenses: row.expenses,
    sales: row.sales,
    received: row.received,
    outstanding: (sales - received).toFixed(2),
    netProfit: (sales - expenses).toFixed(2),
    cashPosition: (received - expenses).toFixed(2),
    hasData: expenses > 0 || sales > 0,
  };
}

async function allCropFinancials(userId) {
  const { rows } = await query(
    `SELECT c.id AS crop_id, c.name AS crop_name, c.season, c.status, f.name AS farm_name,
            COALESCE(e.expenses, 0)::numeric(14,2) AS expenses,
            COALESCE(s.sales, 0)::numeric(14,2) AS sales,
            COALESCE(s.received, 0)::numeric(14,2) AS received
       FROM crops c
       JOIN farms f ON f.id = c.farm_id
       LEFT JOIN (
         SELECT crop_id, SUM(amount) AS expenses FROM crop_expenses GROUP BY crop_id
       ) e ON e.crop_id = c.id
       LEFT JOIN (
         SELECT s.crop_id,
                SUM(s.total_amount) AS sales,
                SUM(COALESCE(p.paid, 0)) AS received
           FROM crop_sales s
           LEFT JOIN (
             SELECT sale_id, SUM(amount) AS paid FROM crop_payments GROUP BY sale_id
           ) p ON p.sale_id = s.id
          GROUP BY s.crop_id
       ) s ON s.crop_id = c.id
      WHERE c.user_id = $1
      ORDER BY c.created_at DESC`,
    [userId]
  );

  return rows.map((row) => ({
    ...row,
    outstanding: (Number(row.sales) - Number(row.received)).toFixed(2),
    netProfit: (Number(row.sales) - Number(row.expenses)).toFixed(2),
  }));
}

async function dehatOverview(userId) {
  const { rows } = await query(
    `SELECT
        (SELECT count(*)::int FROM farms WHERE user_id = $1 AND is_archived = false) AS farms,
        (SELECT count(*)::int FROM crops WHERE user_id = $1) AS crops,
        (SELECT COALESCE(SUM(area_acres), 0)::numeric(12,2) FROM land_records WHERE user_id = $1) AS land_area_acres,
        (SELECT COALESCE(SUM(amount), 0)::numeric(14,2) FROM crop_expenses WHERE user_id = $1) AS expenses,
        (SELECT COALESCE(SUM(total_amount), 0)::numeric(14,2) FROM crop_sales WHERE user_id = $1) AS sales,
        (SELECT COALESCE(SUM(amount), 0)::numeric(14,2) FROM crop_payments WHERE user_id = $1) AS received`,
    [userId]
  );
  const row = rows[0];
  return {
    ...row,
    outstanding: (Number(row.sales) - Number(row.received)).toFixed(2),
    netProfit: (Number(row.sales) - Number(row.expenses)).toFixed(2),
    hasData: row.farms > 0 || row.crops > 0,
  };
}

module.exports = {
  listFarms,
  getFarm,
  createFarm,
  updateFarm,
  deleteFarm,
  listLandRecords,
  createLandRecord,
  deleteLandRecord,
  listCrops,
  getCrop,
  createCrop,
  updateCrop,
  deleteCrop,
  listCropExpenses,
  createCropExpense,
  deleteCropExpense,
  listCropSales,
  createCropSale,
  deleteCropSale,
  listSalePayments,
  createSalePayment,
  deleteSalePayment,
  cropFinancials,
  allCropFinancials,
  dehatOverview,
};
