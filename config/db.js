/**
 * config/db.js
 * ─────────────────────────────────────────────────────────
 * Database connection layer.
 * Implements "Statelessness" + "Resilience" principles from
 * the DecodeLabs spec: the server should be able to lose its
 * DB connection and reconnect without crashing the process.
 * ─────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // Mongoose 8 no longer needs useNewUrlParser/useUnifiedTopology,
      // but serverSelectionTimeoutMS keeps failures fast instead of hanging.
      serverSelectionTimeoutMS: 8000,
    });

    console.log(`✅  MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error(`❌  MongoDB connection error: ${err.message}`);
    // Exit so process managers (pm2 / docker) can restart cleanly —
    // this IS the "regenerate/restart" statelessness principle in practice.
    process.exit(1);
  }
};

// ── Connection event listeners (system integrity checks) ──
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️   MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄  MongoDB reconnected.');
});

mongoose.connection.on('error', (err) => {
  console.error(`❌  MongoDB runtime error: ${err.message}`);
});

module.exports = connectDB;
