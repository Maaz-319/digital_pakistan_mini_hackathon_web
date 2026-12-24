'use strict';

const express = require('express');
const v = require('../lib/validate');
const { asyncHandler } = require('../lib/errors');
const { requireAuth, csrfProtection, setSessionCookie, clearSessionCookie } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rate-limit');
const authService = require('../services/auth-service');

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
});

function requestMeta(req) {
  return { userAgent: req.headers['user-agent'], ip: req.ip };
}

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const email = v.str(body, 'email', {
      required: true,
      max: 254,
      lowercase: true,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      patternMessage: 'Enter a valid email address.',
    });
    const password = v.str(body, 'password', { required: true, max: 200, trim: false });
    const displayName = v.str(body, 'displayName', { required: true, min: 1, max: 80 });

    const { user, session } = await authService.register({
      email,
      password,
      displayName,
      ...requestMeta(req),
    });
    setSessionCookie(res, session.token, session.expiresAt);
    res.status(201).json({ user, csrfToken: session.csrfToken });
  })
);

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const email = v.str(body, 'email', { required: true, max: 254, lowercase: true });
    const password = v.str(body, 'password', { required: true, max: 200, trim: false });

    const { user, session } = await authService.login({ email, password, ...requestMeta(req) });
    setSessionCookie(res, session.token, session.expiresAt);
    res.json({ user, csrfToken: session.csrfToken });
  })
);

router.post(
  '/logout',
  csrfProtection,
  asyncHandler(async (req, res) => {
    if (req.auth) await authService.logout(req.auth.sessionId);
    clearSessionCookie(res);
    res.status(204).end();
  })
);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    if (!req.auth) return res.json({ user: null, csrfToken: null });
    return res.json({
      user: {
        id: String(req.auth.userId),
        email: req.auth.email,
        displayName: req.auth.displayName,
        role: req.auth.role,
      },
      csrfToken: req.auth.csrfToken,
    });
  })
);

router.post(
  '/change-password',
  requireAuth,
  csrfProtection,
  asyncHandler(async (req, res) => {
    const body = v.body(req.body);
    const currentPassword = v.str(body, 'currentPassword', { required: true, max: 200, trim: false });
    const newPassword = v.str(body, 'newPassword', { required: true, max: 200, trim: false });
    await authService.changePassword({
      userId: req.auth.userId,
      sessionId: req.auth.sessionId,
      currentPassword,
      newPassword,
    });
    res.status(204).end();
  })
);

module.exports = router;
