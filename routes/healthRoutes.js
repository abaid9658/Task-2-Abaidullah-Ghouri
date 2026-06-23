/**
 * routes/healthRoutes.js
 * ─────────────────────────────────────────────────────────
 * "System integrity checks (stable)" — a lightweight vital-
 * sign endpoint. Production systems poll this to confirm
 * Low Latency + High Availability (Portfolio Impact metrics
 * from the spec) without touching real business logic.
 * ─────────────────────────────────────────────────────────
 */

const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const ApiResponse = require('../utils/apiResponse');

router.get('/', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbState = dbStates[mongoose.connection.readyState] || 'unknown';

  return ApiResponse.success(res, 200, {
    status: 'ok',
    uptimeSeconds: Math.floor(process.uptime()),
    database: dbState,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
