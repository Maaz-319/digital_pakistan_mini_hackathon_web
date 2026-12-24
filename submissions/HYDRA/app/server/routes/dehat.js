'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth, csrfProtection } = require('../middleware/auth');
const farms = require('../services/farm-service');

const router = express.Router();
router.use(requireAuth, csrfProtection);

const SEASONS = ['kharif', 'rabi', 'zaid', 'perennial', 'other'];
const CROP_STATUSES = ['planned', 'growing', 'harvested', 'sold', 'closed', 'failed'];
const EXPENSE_CATEGORIES = [
  'seeds', 'fertilizer', 'pesticide', 'labour', 'irrigation',
  'machinery', 'transport', 'land_preparation', 'harvesting', 'other',
];
const OWNERSHIP = ['owned', 'leased', 'shared', 'other'];

// --- Overview --------------------------------------------------------------

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    res.json(await farms.dehatOverview(req.auth.userId));
  })
);

router.get(
  '/financials',
  asyncHandler(async (req, res) => {
    res.json({ items: await farms.allCropFinancials(req.auth.userId) });
  })
);

// --- Farms -----------------------------------------------------------------

router.get(
  '/farms',
  asyncHandler(async (req, res) => {
    res.json({ items: await farms.listFarms(req.auth.userId) });
  })
);

router.post(
  '/farms',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const farm = await farms.createFarm(req.auth.userId, {
      name: v.str(body, 'name', { required: true, min: 1, max: 120 }),
      provinceId: v.id(body, 'provinceId', {}),
      districtId: v.id(body, 'districtId', {}),
      tehsilId: v.id(body, 'tehsilId', {}),
      village: v.str(body, 'village', { max: 160 }),
      totalAreaAcres: v.decimal(body, 'totalAreaAcres', { maxIntegerDigits: 10, decimals: 2 }),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(farm);
  })
);

router.get(
  '/farms/:id',
  asyncHandler(async (req, res) => {
    res.json(await farms.getFarm(req.auth.userId, v.id(req.params, 'id')));
  })
);

router.patch(
  '/farms/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const farm = await farms.updateFarm(req.auth.userId, v.id(req.params, 'id'), {
      name: v.str(body, 'name', { min: 1, max: 120 }),
      provinceId: v.id(body, 'provinceId', {}),
      districtId: v.id(body, 'districtId', {}),
      tehsilId: v.id(body, 'tehsilId', {}),
      village: v.str(body, 'village', { max: 160 }),
      totalAreaAcres: v.decimal(body, 'totalAreaAcres', { maxIntegerDigits: 10, decimals: 2 }),
      notes: v.str(body, 'notes', { max: 2000 }),
      isArchived: v.bool(body, 'isArchived', {}),
    });
    res.json(farm);
  })
);

router.delete(
  '/farms/:id',
  asyncHandler(async (req, res) => {
    await farms.deleteFarm(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Land records ----------------------------------------------------------

router.get(
  '/farms/:id/land-records',
  asyncHandler(async (req, res) => {
    res.json({ items: await farms.listLandRecords(req.auth.userId, v.id(req.params, 'id')) });
  })
);

router.post(
  '/farms/:id/land-records',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const record = await farms.createLandRecord(req.auth.userId, v.id(req.params, 'id'), {
      khasraNumber: v.str(body, 'khasraNumber', { max: 80 }),
      areaAcres: v.decimal(body, 'areaAcres', { required: true, maxIntegerDigits: 10, decimals: 2 }),
      ownership: v.str(body, 'ownership', { enum: OWNERSHIP }),
      leaseAmount: v.decimal(body, 'leaseAmount', { allowZero: true }),
      leaseStart: v.date(body, 'leaseStart', {}),
      leaseEnd: v.date(body, 'leaseEnd', {}),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(record);
  })
);

router.delete(
  '/land-records/:id',
  asyncHandler(async (req, res) => {
    await farms.deleteLandRecord(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Crops -----------------------------------------------------------------

router.get(
  '/crops',
  asyncHandler(async (req, res) => {
    res.json({
      items: await farms.listCrops(req.auth.userId, {
        farmId: v.id(req.query, 'farmId', {}),
        status: v.str(req.query, 'status', { enum: CROP_STATUSES }),
        season: v.str(req.query, 'season', { enum: SEASONS }),
      }),
    });
  })
);

router.post(
  '/crops',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const crop = await farms.createCrop(req.auth.userId, {
      farmId: v.id(body, 'farmId', { required: true }),
      name: v.str(body, 'name', { required: true, min: 1, max: 120 }),
      variety: v.str(body, 'variety', { max: 120 }),
      season: v.str(body, 'season', { enum: SEASONS }),
      sownOn: v.date(body, 'sownOn', {}),
      harvestedOn: v.date(body, 'harvestedOn', {}),
      areaAcres: v.decimal(body, 'areaAcres', { maxIntegerDigits: 10, decimals: 2 }),
      expectedYield: v.num(body, 'expectedYield', { min: 0 }),
      actualYield: v.num(body, 'actualYield', { min: 0 }),
      yieldUnit: v.str(body, 'yieldUnit', { max: 30 }),
      status: v.str(body, 'status', { enum: CROP_STATUSES }),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(crop);
  })
);

router.get(
  '/crops/:id',
  asyncHandler(async (req, res) => {
    res.json(await farms.getCrop(req.auth.userId, v.id(req.params, 'id')));
  })
);

router.patch(
  '/crops/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const crop = await farms.updateCrop(req.auth.userId, v.id(req.params, 'id'), {
      name: v.str(body, 'name', { min: 1, max: 120 }),
      variety: v.str(body, 'variety', { max: 120 }),
      season: v.str(body, 'season', { enum: SEASONS }),
      sownOn: v.date(body, 'sownOn', {}),
      harvestedOn: v.date(body, 'harvestedOn', {}),
      areaAcres: v.decimal(body, 'areaAcres', { maxIntegerDigits: 10, decimals: 2 }),
      expectedYield: v.num(body, 'expectedYield', { min: 0 }),
      actualYield: v.num(body, 'actualYield', { min: 0 }),
      yieldUnit: v.str(body, 'yieldUnit', { max: 30 }),
      status: v.str(body, 'status', { enum: CROP_STATUSES }),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.json(crop);
  })
);

router.delete(
  '/crops/:id',
  asyncHandler(async (req, res) => {
    await farms.deleteCrop(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

router.get(
  '/crops/:id/financials',
  asyncHandler(async (req, res) => {
    res.json(await farms.cropFinancials(req.auth.userId, v.id(req.params, 'id')));
  })
);

// --- Crop expenses ---------------------------------------------------------

router.get(
  '/crops/:id/expenses',
  asyncHandler(async (req, res) => {
    res.json({ items: await farms.listCropExpenses(req.auth.userId, v.id(req.params, 'id')) });
  })
);

router.post(
  '/crops/:id/expenses',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const expense = await farms.createCropExpense(req.auth.userId, v.id(req.params, 'id'), {
      category: v.str(body, 'category', { required: true, enum: EXPENSE_CATEGORIES }),
      amount: v.decimal(body, 'amount', { required: true }),
      incurredOn: v.date(body, 'incurredOn', { required: true }),
      description: v.str(body, 'description', { max: 500 }),
      vendor: v.str(body, 'vendor', { max: 160 }),
      receiptRef: v.str(body, 'receiptRef', { max: 120 }),
    });
    res.status(201).json(expense);
  })
);

router.delete(
  '/expenses/:id',
  asyncHandler(async (req, res) => {
    await farms.deleteCropExpense(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Crop sales ------------------------------------------------------------

router.get(
  '/crops/:id/sales',
  asyncHandler(async (req, res) => {
    res.json({ items: await farms.listCropSales(req.auth.userId, v.id(req.params, 'id')) });
  })
);

router.post(
  '/crops/:id/sales',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const sale = await farms.createCropSale(req.auth.userId, v.id(req.params, 'id'), {
      buyerName: v.str(body, 'buyerName', { max: 160 }),
      quantity: v.decimal(body, 'quantity', { required: true, maxIntegerDigits: 12, decimals: 3 }),
      unit: v.str(body, 'unit', { max: 20, fallback: 'kg' }),
      unitPrice: v.decimal(body, 'unitPrice', { allowZero: true }),
      totalAmount: v.decimal(body, 'totalAmount', { required: true }),
      soldOn: v.date(body, 'soldOn', { required: true }),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(sale);
  })
);

router.delete(
  '/sales/:id',
  asyncHandler(async (req, res) => {
    await farms.deleteCropSale(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Sale payments ---------------------------------------------------------

router.get(
  '/sales/:id/payments',
  asyncHandler(async (req, res) => {
    res.json({ items: await farms.listSalePayments(req.auth.userId, v.id(req.params, 'id')) });
  })
);

router.post(
  '/sales/:id/payments',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const payment = await farms.createSalePayment(req.auth.userId, v.id(req.params, 'id'), {
      amount: v.decimal(body, 'amount', { required: true }),
      receivedOn: v.date(body, 'receivedOn', { required: true }),
      method: v.str(body, 'method', { max: 60 }),
      reference: v.str(body, 'reference', { max: 120 }),
      notes: v.str(body, 'notes', { max: 2000 }),
    });
    res.status(201).json(payment);
  })
);

router.delete(
  '/payments/:id',
  asyncHandler(async (req, res) => {
    await farms.deleteSalePayment(req.auth.userId, v.id(req.params, 'id'));
    res.status(204).end();
  })
);

module.exports = router;
