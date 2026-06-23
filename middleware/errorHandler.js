/**
 * middleware/errorHandler.js
 * ─────────────────────────────────────────────────────────
 * "Communicating State: The Server's Tone"
 * Centralized error handler — every error in the system,
 * whatever its origin (validation, Mongoose, programmer
 * error), exits through this single gate as a predictable
 * JSON envelope with the correct semantic status code.
 * ─────────────────────────────────────────────────────────
 */

const ApiError = require('../utils/ApiError');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  // ── Translate known error types into ApiError ──────────

  // Mongoose bad ObjectId cast (e.g. malformed :id slipping through)
  if (err.name === 'CastError') {
    error = ApiError.badRequest(`Invalid value for field '${err.path}'`, 'INVALID_ID');
  }

  // Mongoose schema validation errors (the syntactic layer)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    error = ApiError.badRequest('Validation failed', 'VALIDATION_ERROR');
    error.details = messages;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = ApiError.badRequest(`Duplicate value for '${field}'`, 'DUPLICATE_KEY');
  }

  // Malformed JSON body (express.json() throws a SyntaxError)
  if (err.type === 'entity.parse.failed') {
    error = ApiError.badRequest('Malformed JSON in request body', 'INVALID_JSON');
  }

  // Fallback: unknown / unhandled error → 500
  if (!(error instanceof ApiError)) {
    console.error('🔥 Unhandled error:', err);
    error = ApiError.internal(
      process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
    );
  }

  const responseBody = {
    success: false,
    error: {
      message: error.message,
      code: error.code || 'ERROR',
    },
  };

  if (error.details) {
    responseBody.error.details = error.details;
  }

  // Include stack trace only outside production — helps DX without leaking internals
  if (process.env.NODE_ENV !== 'production') {
    responseBody.error.stack = err.stack;
  }

  res.status(error.statusCode || 500).json(responseBody);
}

/**
 * 404 handler for routes that don't match any defined endpoint.
 * Sits at the very end of the middleware chain.
 */
function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`, 'ROUTE_NOT_FOUND'));
}

module.exports = { errorHandler, notFoundHandler };
