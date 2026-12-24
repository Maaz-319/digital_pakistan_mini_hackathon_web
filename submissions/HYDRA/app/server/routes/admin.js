'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler, badRequest } = require('../lib/errors');
const { requireAdmin, csrfProtection } = require('../middleware/auth');
const research = require('../services/research-service');
const status = require('../services/status-service');
const mandi = require('../services/mandi-service');
const scheduler = require('../research/scheduler');

const router = express.Router();
router.use(requireAdmin, csrfProtection);

// --- System status ---------------------------------------------------------

router.get(
  '/status',
  asyncHandler(async (req, res) => {
    res.json(await status.getSystemStatus());
  })
);

// --- Sources ---------------------------------------------------------------

router.get(
  '/sources',
  asyncHandler(async (req, res) => {
    res.json({ items: await research.listSources() });
  })
);

function sourceFields(body, { partial = false } = {}) {
  const required = !partial;
  return {
    key: partial
      ? undefined
      : v.str(body, 'key', {
          required,
          min: 2,
          max: 64,
          lowercase: true,
          pattern: /^[a-z0-9][a-z0-9_-]{1,63}$/,
          patternMessage: 'Key must be lowercase letters, digits, dashes or underscores.',
        }),
    name: v.str(body, 'name', { required, min: 1, max: 200 }),
    description: v.str(body, 'description', { max: 2000 }),
    sourceType: v.str(body, 'sourceType', { required, enum: research.SOURCE_TYPES }),
    purpose: v.str(body, 'purpose', { enum: research.SOURCE_PURPOSES }),
    baseUrl: v.str(body, 'baseUrl', {
      required,
      max: 2000,
      pattern: /^https?:\/\//,
      patternMessage: 'baseUrl must start with http:// or https://.',
    }),
    config: research.validateSourceConfig(body.config),
    isEnabled: v.bool(body, 'isEnabled', {}),
    requiresCredentials: v.bool(body, 'requiresCredentials', {}),
    credentialEnvVar: v.str(body, 'credentialEnvVar', {
      max: 100,
      pattern: /^[A-Z][A-Z0-9_]*$/,
      patternMessage: 'credentialEnvVar must be an environment variable name such as SEARCH_API_KEY.',
    }),
    reliability: v.str(body, 'reliability', { enum: research.RELIABILITY }),
  };
}

router.post(
  '/sources',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    res.status(201).json(await research.createSource(sourceFields(body)));
  })
);

router.patch(
  '/sources/:id',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    if (body.sourceType !== undefined) {
      throw badRequest('sourceType cannot be changed after creation. Create a new source instead.');
    }
    if (body.key !== undefined) {
      throw badRequest('key cannot be changed after creation.');
    }
    res.json(await research.updateSource(v.id(req.params, 'id'), sourceFields(body, { partial: true })));
  })
);

router.delete(
  '/sources/:id',
  asyncHandler(async (req, res) => {
    await research.deleteSource(v.id(req.params, 'id'));
    res.status(204).end();
  })
);

// --- Research jobs ---------------------------------------------------------

router.get(
  '/jobs',
  asyncHandler(async (req, res) => {
    const limit = v.num(req.query, 'limit', { integer: true, min: 1, max: 100, fallback: 25 });
    res.json({ items: await research.listJobs({ limit }) });
  })
);

router.get(
  '/jobs/:id',
  asyncHandler(async (req, res) => {
    res.json(await research.getJob(v.id(req.params, 'id')));
  })
);

router.post(
  '/research/trigger',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body || {});
    const job = await research.triggerJob({
      jobType: v.str(body, 'jobType', {
        enum: ['full', 'mandi', 'opportunities'],
        fallback: 'full',
      }),
      userId: req.auth.userId,
    });
    scheduler.kick();
    res.status(202).json(job);
  })
);

router.get(
  '/research/schedule',
  asyncHandler(async (req, res) => {
    res.json(await research.getSchedule());
  })
);

router.patch(
  '/research/schedule',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const schedule = await research.updateSchedule({
      intervalHours: v.num(body, 'intervalHours', { integer: true, min: 1, max: 168 }),
      isPaused: v.bool(body, 'isPaused', {}),
      runNow: v.bool(body, 'runNow', {}),
    });
    scheduler.kick();
    res.json(schedule);
  })
);

// --- Review queues ---------------------------------------------------------

router.get(
  '/mandi/pending',
  asyncHandler(async (req, res) => {
    const limit = v.num(req.query, 'limit', { integer: true, min: 1, max: 200, fallback: 100 });
    res.json({ items: await mandi.pendingForReview(limit) });
  })
);

router.post(
  '/mandi/verify',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    if (!Array.isArray(body.ids) || body.ids.length === 0 || body.ids.length > 500) {
      throw badRequest('ids must be a non-empty array of at most 500 price ids.');
    }
    const ids = body.ids.map((id) => Number(id));
    if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
      throw badRequest('Every id must be a positive integer.');
    }
    const decision = v.str(body, 'decision', { required: true, enum: ['verified', 'rejected'] });
    res.json(await mandi.bulkVerifyPrices(ids, req.auth.userId, decision));
  })
);

router.post(
  '/mandi/:id/verify',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const decision = v.str(body, 'decision', { required: true, enum: ['verified', 'rejected'] });
    res.json(await mandi.verifyPrice(v.id(req.params, 'id'), req.auth.userId, decision));
  })
);

router.post(
  '/opportunities/:id/verify',
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    res.status(201).json(
      await research.verifyOpportunity(
        v.id(req.params, 'id'),
        {
          status: v.str(body, 'status', { required: true, enum: ['verified', 'rejected', 'needs_review'] }),
          notes: v.str(body, 'notes', { max: 2000 }),
          sourceUrl: v.str(body, 'sourceUrl', { max: 2000 }),
        },
        req.auth.userId
      )
    );
  })
);

// --- Admin settings --------------------------------------------------------

router.get(
  '/settings',
  asyncHandler(async (req, res) => {
    res.json({ items: await research.listAdminSettings() });
  })
);

router.put(
  '/settings/:key',
  asyncHandler(async (req, res) => {
    const key = v.str(req.params, 'key', {
      required: true,
      max: 100,
      pattern: /^[a-z0-9_.-]+$/,
      patternMessage: 'Invalid setting key.',
    });
    const body = v.body(req.body);
    if (!Object.prototype.hasOwnProperty.call(body, 'value')) {
      throw badRequest('"value" is required.');
    }
    if (JSON.stringify(body.value).length > 20_000) {
      throw badRequest('Setting value is too large (max 20 KB).');
    }
    res.json(await research.setAdminSetting(key, body.value, req.auth.userId));
  })
);

module.exports = router;
