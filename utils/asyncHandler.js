/**
 * utils/asyncHandler.js
 * ─────────────────────────────────────────────────────────
 * Wraps async route handlers so rejected promises are
 * automatically forwarded to Express's error-handling
 * middleware instead of crashing the process or requiring
 * a try/catch in every single controller.
 * ─────────────────────────────────────────────────────────
 */

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
