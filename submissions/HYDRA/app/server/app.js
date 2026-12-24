'use strict';

const express = require('express');
const path = require('node:path');
const config = require('./config');
const { securityHeaders, requestLogger } = require('./middleware/security');
const { attachAuth } = require('./middleware/auth');
const { jsonCompression } = require('./middleware/compress');
const { notFound } = require('./lib/errors');
const { errorHandler } = require('./middleware/error-handler');
const apiRouter = require('./routes');

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', 1);

app.use(securityHeaders);
app.use(requestLogger);
app.use(express.json({ limit: '256kb' }));
app.use(jsonCompression);
// Session lookup only for API traffic; static assets must not hit the database.
app.use('/api', attachAuth, apiRouter);

const publicDir = path.join(__dirname, '..', 'public');
app.use(
  express.static(publicDir, {
    index: 'index.html',
    maxAge: config.isProduction ? '1h' : 0,
  })
);

// Single-page app fallback for non-API, non-asset routes. A missing .js or
// .css file must stay a 404 instead of receiving index.html.
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  if (path.extname(req.path)) return next();
  return res.sendFile(path.join(publicDir, 'index.html'), (error) => {
    if (error) next(error);
  });
});

app.use((req, res, next) => next(notFound()));
app.use(errorHandler);

module.exports = app;
