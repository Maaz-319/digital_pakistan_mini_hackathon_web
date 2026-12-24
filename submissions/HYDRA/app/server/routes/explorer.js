'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth } = require('../middleware/auth');
const opportunities = require('../services/opportunity-service');

const router = express.Router();
router.use(requireAuth);

// Province -> District -> Tehsil is resolved with the geography endpoints;
// the explorer itself is tehsil-scoped so evidence can never be mislabelled.
router.get(
  '/tehsil/:tehsilId',
  asyncHandler(async (req, res) => {
    res.json(await opportunities.explorerForTehsil(v.id(req.params, 'tehsilId')));
  })
);

module.exports = router;
