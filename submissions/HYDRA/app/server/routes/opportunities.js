'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth } = require('../middleware/auth');
const opportunities = require('../services/opportunity-service');

const router = express.Router();
router.use(requireAuth);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    res.json({ items: await opportunities.listCategories() });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const q = req.query;
    res.json(
      await opportunities.listOpportunities({
        categoryId: v.id(q, 'categoryId', {}),
        provinceId: v.id(q, 'provinceId', {}),
        classification: v.str(q, 'classification', {
          enum: ['active_business', 'official_project', 'announced', 'researched', 'historical'],
        }),
        limit: v.num(q, 'limit', { integer: true, min: 1, max: 200, fallback: 50 }),
        offset: v.num(q, 'offset', { integer: true, min: 0, fallback: 0 }),
      })
    );
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await opportunities.getOpportunity(v.id(req.params, 'id')));
  })
);

module.exports = router;
