'use strict';

const express = require('express');
const path = require('node:path');
const { noStore } = require('../middleware/security');
const { asyncHandler, notFound } = require('../lib/errors');
const db = require('../db/pool');
const config = require('../config');

const pkg = require(path.join(__dirname, '..', '..', 'package.json'));

const router = express.Router();
router.use(noStore);

router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const database = await db.checkDatabase();
    const schema = database.connected ? await db.getSchemaStatus() : { migrated: false };
    const status = database.connected ? (schema.migrated ? 'ok' : 'degraded') : 'unavailable';
    res.status(database.connected ? 200 : 503).json({
      status,
      application: 'HisaabHub',
      version: pkg.version,
      time: new Date().toISOString(),
      database: {
        status: database.connected ? 'connected' : 'disconnected',
        latencyMs: database.latencyMs,
        error: database.error,
      },
      schema,
    });
  })
);

router.get('/meta', (req, res) => {
  res.json({
    name: 'HisaabHub',
    version: pkg.version,
    timezone: config.timezone,
    description: 'Financial management and agricultural intelligence for Pakistan',
  });
});

router.use('/auth', require('./auth'));
router.use('/geography', require('./geography'));
router.use('/finance', require('./finance'));
router.use('/dehat', require('./dehat'));
router.use('/mandi', require('./mandi'));
router.use('/opportunities', require('./opportunities'));
router.use('/explorer', require('./explorer'));
router.use('/admin', require('./admin'));
router.use('/settings', require('./settings'));

router.use((req, res, next) => next(notFound('API endpoint not found.')));

module.exports = router;
