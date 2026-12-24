'use strict';

const { tooMany } = require('../lib/errors');

/**
 * Small in-memory fixed-window rate limiter. Adequate for a single-process
 * deployment; docs/SECURITY.md describes the multi-instance consideration.
 */
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, message, keyPrefix = 'rl' } = {}) {
  const buckets = new Map();
  let lastSweep = Date.now();

  function sweep(now) {
    if (now - lastSweep < windowMs) return;
    lastSweep = now;
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }

  return function rateLimiter(req, res, next) {
    const now = Date.now();
    sweep(now);
    const identity = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${identity}`;
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    const remaining = Math.max(0, max - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return next(tooMany(message || 'Too many requests. Please wait and try again.'));
    }
    next();
  };
}

module.exports = { createRateLimiter };
