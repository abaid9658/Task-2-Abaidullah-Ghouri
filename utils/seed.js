/**
 * utils/seed.js
 * ─────────────────────────────────────────────────────────
 * Populates the database with sample tasks for quick demo /
 * grading purposes. Run with: npm run seed
 * ─────────────────────────────────────────────────────────
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Task = require('../models/Task');

const sampleTasks = [
  {
    title: 'Design REST API schema',
    description: 'Define Task model fields, validation rules, and indexes.',
    status: 'completed',
    priority: 'high',
    tags: ['backend', 'planning'],
  },
  {
    title: 'Implement CRUD endpoints',
    description: 'Build GET, POST, PUT, PATCH, DELETE routes for /tasks.',
    status: 'completed',
    priority: 'high',
    tags: ['backend', 'express'],
  },
  {
    title: 'Add input validation middleware',
    description: 'Syntactic + semantic validation layers before DB writes.',
    status: 'in-progress',
    priority: 'high',
    tags: ['backend', 'validation'],
  },
  {
    title: 'Write API documentation',
    description: 'Document every endpoint with example requests/responses.',
    status: 'in-progress',
    priority: 'medium',
    tags: ['docs'],
  },
  {
    title: 'Add rate limiting',
    description: 'Protect endpoints from abuse using express-rate-limit.',
    status: 'pending',
    priority: 'medium',
    tags: ['security'],
  },
  {
    title: 'Deploy to production',
    description: 'Push to Render/Railway and connect MongoDB Atlas.',
    status: 'pending',
    priority: 'low',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    tags: ['devops'],
  },
];

const seed = async () => {
  try {
    await connectDB();
    await Task.deleteMany({});
    const created = await Task.insertMany(sampleTasks);
    console.log(`✅  Seeded ${created.length} tasks.`);
  } catch (err) {
    console.error('❌  Seeding failed:', err.message);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

seed();
