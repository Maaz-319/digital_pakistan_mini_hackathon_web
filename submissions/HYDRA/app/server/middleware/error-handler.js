'use strict';

const logger = require('../lib/logger');
const { AppError } = require('../lib/errors');

const DATABASE_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  '08001',
  '08004',
  '08006',
  '57P01',
]);

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred.';
  let details;

  if (err instanceof AppError) {
    status = err.status;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body is not valid JSON.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'The request body is too large.';
  } else if (DATABASE_ERROR_CODES.has(err.code)) {
    status = 503;
    code = 'DATABASE_UNAVAILABLE';
    message = 'The database is not available. Check the server configuration and try again.';
  } else if (err.code === '23505') {
    status = 409;
    code = 'CONFLICT';
    message = 'A record with these details already exists.';
  } else if (err.code === '23503') {
    status = 409;
    code = 'CONFLICT';
    message = 'This operation conflicts with related records.';
  } else if (err.code === '23514' || err.code === '22P02' || err.code === '22001') {
    status = 422;
    code = 'VALIDATION_ERROR';
    message = 'One or more values are invalid.';
  }

  if (status >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${status}`, err.stack || err.message);
  } else {
    logger.debug(`${req.method} ${req.originalUrl} -> ${status} ${message}`);
  }

  const body = { error: { code, message } };
  if (details !== undefined) body.error.details = details;
  if (req.requestId) body.error.requestId = req.requestId;
  res.status(status).json(body);
}

module.exports = { errorHandler };
