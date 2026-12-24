'use strict';

class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.expose = true;
  }
}

const errors = {
  AppError,
  badRequest: (message = 'Invalid request.', details) =>
    new AppError(400, 'BAD_REQUEST', message, details),
  validation: (message = 'The submitted data is invalid.', details) =>
    new AppError(422, 'VALIDATION_ERROR', message, details),
  unauthorized: (message = 'You must sign in to continue.') =>
    new AppError(401, 'UNAUTHENTICATED', message),
  forbidden: (message = 'You do not have access to this resource.') =>
    new AppError(403, 'FORBIDDEN', message),
  notFound: (message = 'The requested resource was not found.') =>
    new AppError(404, 'NOT_FOUND', message),
  conflict: (message = 'The request conflicts with the current state.', details) =>
    new AppError(409, 'CONFLICT', message, details),
  tooMany: (message = 'Too many requests. Please wait and try again.') =>
    new AppError(429, 'RATE_LIMITED', message),
  unavailable: (message = 'The service is not available right now.') =>
    new AppError(503, 'SERVICE_UNAVAILABLE', message),
  internal: (message = 'An unexpected error occurred.') =>
    new AppError(500, 'INTERNAL_ERROR', message),
};

/** Wraps async route handlers so rejected promises reach the error middleware. */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = { ...errors, asyncHandler };
