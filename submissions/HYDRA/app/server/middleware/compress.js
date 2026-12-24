'use strict';

const zlib = require('node:zlib');

const MIN_BYTES = 1024;

/**
 * Compresses JSON API responses above 1 KB with gzip when the client accepts
 * it. Large list endpoints (mandi prices, research status) shrink by ~85-90%.
 * HTML/CSS/JS remain served by express.static.
 */
function jsonCompression(req, res, next) {
  if (req.method === 'HEAD' || !req.path.startsWith('/api')) return next();
  res.setHeader('Vary', 'Accept-Encoding');
  if (!/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))) return next();

  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.headersSent) return res;
    let payload;
    try {
      payload = Buffer.from(JSON.stringify(body));
    } catch {
      return json(body);
    }
    if (payload.length < MIN_BYTES) return json(body);

    const zipped = zlib.gzipSync(payload, { level: 6 });
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Length', String(zipped.length));
    res.end(zipped);
    return res;
  };
  next();
}

module.exports = { jsonCompression, MIN_BYTES };
