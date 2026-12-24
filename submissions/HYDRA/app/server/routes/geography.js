'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth } = require('../middleware/auth');
const geo = require('../services/geo-service');

const router = express.Router();
router.use(requireAuth);

router.get(
  '/provinces',
  asyncHandler(async (req, res) => {
    res.json({ items: await geo.listProvinces() });
  })
);

router.get(
  '/districts',
  asyncHandler(async (req, res) => {
    const provinceId = v.id(req.query, 'provinceId', { required: true });
    res.json({ items: await geo.listDistricts(provinceId) });
  })
);

router.get(
  '/tehsils',
  asyncHandler(async (req, res) => {
    const districtId = v.id(req.query, 'districtId', { required: true });
    res.json({ items: await geo.listTehsils(districtId) });
  })
);

module.exports = router;
