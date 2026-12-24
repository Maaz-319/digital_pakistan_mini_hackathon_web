'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth } = require('../middleware/auth');
const mandi = require('../services/mandi-service');

const router = express.Router();
router.use(requireAuth);

router.get(
  '/prices',
  asyncHandler(async (req, res) => {
    const q = req.query;
    const isAdmin = req.auth.role === 'admin';
    let status = v.str(q, 'status', { enum: ['verified', 'pending', 'rejected', 'all'] });
    if (!isAdmin && status && status !== 'verified') status = 'verified';
    res.json(
      await mandi.listPrices({
        crop: v.str(q, 'crop', { max: 120 }),
        provinceId: v.id(q, 'provinceId', {}),
        districtId: v.id(q, 'districtId', {}),
        marketId: v.id(q, 'marketId', {}),
        from: v.date(q, 'from', {}),
        to: v.date(q, 'to', {}),
        status,
        latest: q.latest === '1' || q.latest === 'true',
        limit: v.num(q, 'limit', { integer: true, min: 1, max: 200, fallback: 50 }),
        offset: v.num(q, 'offset', { integer: true, min: 0, fallback: 0 }),
      })
    );
  })
);

router.get(
  '/crops',
  asyncHandler(async (req, res) => {
    res.json({ items: await mandi.listCrops() });
  })
);

router.get(
  '/markets',
  asyncHandler(async (req, res) => {
    res.json({ items: await mandi.listMarkets() });
  })
);

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    res.json(await mandi.overview({ includeReview: req.auth.role === 'admin' }));
  })
);

router.get(
  '/comparison',
  asyncHandler(async (req, res) => {
    const cropSlug = v.str(req.query, 'crop', { required: true, max: 120 });
    res.json(await mandi.comparison({ cropSlug }));
  })
);

module.exports = router;
