/**
 * server.js
 * ─────────────────────────────────────────────────────────
 * Entry point. Boots the database connection, then starts
 * the HTTP listener. Also implements graceful shutdown and
 * crash-safety nets — embodying "Statelessness: the ability
 * to regenerate/restart" from the spec.
 * ─────────────────────────────────────────────────────────
 */

require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

let server;

const startServer = async () => {
  await connectDB();

  server = app.listen(PORT, () => {
    console.log('─────────────────────────────────────────────');
    console.log(`🚀  Task Manager API running on port ${PORT}`);
    console.log(`🌐  http://localhost:${PORT}`);
    console.log(`🩺  Health check: http://localhost:${PORT}/api/health`);
    console.log(`📦  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('─────────────────────────────────────────────');
  });
};

startServer();

// ── Graceful shutdown (resilience / statelessness) ──────────
const shutdown = (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(() => {
      console.log('✅  HTTP server closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// ── Safety nets for uncaught problems ────────────────────────
process.on('unhandledRejection', (err) => {
  console.error('🔥 Unhandled Promise Rejection:', err.message);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

process.on('uncaughtException', (err) => {
  console.error('🔥 Uncaught Exception:', err.message);
  process.exit(1);
});
