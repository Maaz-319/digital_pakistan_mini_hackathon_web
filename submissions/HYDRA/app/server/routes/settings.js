'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth, csrfProtection } = require('../middleware/auth');
const authService = require('../services/auth-service');
const settings = require('../services/settings-service');

const router = express.Router();
router.use(requireAuth, csrfProtection);

router.get(
  '/profile',
  asyncHandler(async (req, res) => {
    res.json(await authService.getProfile(req.auth.userId));
  })
);

router.patch(
  '/profile',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const displayName = v.str(body, 'displayName', { required: true, min: 1, max: 80 });
    res.json(await authService.updateProfile(req.auth.userId, { displayName }));
  })
);

router.get(
  '/export',
  asyncHandler(async (req, res) => {
    const data = await settings.exportUserData(req.auth.userId);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hisaabhub-export-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.send(JSON.stringify(data, null, 2));
  })
);

module.exports = router;
