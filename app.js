/**
 * app.js
 * ─────────────────────────────────────────────────────────
 * Scaling the Mind (Gateway Architecture):
 * This file is the API Gateway / "Brain Stem" — it decouples
 * cross-cutting concerns (security headers, logging, CORS,
 * rate limiting, body parsing) from business logic, and
 * centralizes control before routing requests down into the
 * resource-specific "Microservice-style" route modules.
 * ─────────────────────────────────────────────────────────
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const taskRoutes = require('./routes/taskRoutes');
const healthRoutes = require('./routes/healthRoutes');
const apiLimiter = require('./middleware/rateLimiter');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const ApiResponse = require('./utils/apiResponse');

const app = express();

// ── Security headers (Autonomic Defense) ───────────────────
app.use(helmet());

// ── CORS — allow the frontend (e.g. the portfolio / any client) ──
app.use(cors());

// ── Request logging (observability / DX) ───────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Body parsing — JSON is "The Neurotransmitter" ──────────
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ── Rate limiting (Circuit Breaker) on all /api routes ─────
app.use('/api', apiLimiter);

// ── Root — simple API index for discoverability (DX) ───────
app.get('/', (req, res) => {
  return ApiResponse.success(res, 200, {
    name: 'Task Manager API',
    version: 'v1',
    description: 'DecodeLabs Full Stack Project 2 — Backend API Development',
    endpoints: {
      health: 'GET /api/health',
      tasks: 'GET /api/v1/tasks',
      taskById: 'GET /api/v1/tasks/:id',
      createTask: 'POST /api/v1/tasks',
      updateTask: 'PUT /api/v1/tasks/:id',
      updateStatus: 'PATCH /api/v1/tasks/:id/status',
      deleteTask: 'DELETE /api/v1/tasks/:id',
      stats: 'GET /api/v1/tasks/stats/summary',
    },
    documentation: 'See README.md for full request/response examples',
  });
});

// ── Routes (Microservices, conceptually decoupled) ──────────
app.use('/api/health', healthRoutes);
app.use('/api/v1/tasks', taskRoutes);

// ── 404 handler — must come after all valid routes ─────────
app.use(notFoundHandler);

// ── Global error handler — must be LAST middleware ──────────
app.use(errorHandler);

module.exports = app;
