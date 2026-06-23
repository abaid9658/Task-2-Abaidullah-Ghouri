/**
 * middleware/rateLimiter.js
 * ─────────────────────────────────────────────────────────
 * Autonomic Defense: Security & Resilience
 * "Circuit Breakers: Isolating failure to establish
 *  self-healing systems."
 *
 * A simple sliding-window rate limiter protects the API from
 * being overwhelmed — once a client exceeds the threshold,
 * the circuit "opens" and returns 429 Too Many Requests
 * instead of letting load cascade into the database.
 * ─────────────────────────────────────────────────────────
 */

const rateLimit = require('express-rate-limit');
const ApiError = require('../utils/ApiError');

const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000, // 15 min
  max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  standardHeaders: true, // adds RateLimit-* headers (semantic, predictable)
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(ApiError.tooManyRequests('Too many requests — please try again later.'));
  },
});

module.exports = apiLimiter;
