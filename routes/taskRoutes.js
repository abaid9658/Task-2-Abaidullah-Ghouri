/**
 * routes/taskRoutes.js
 * ─────────────────────────────────────────────────────────
 * The Language of Nerves: RESTful Naming
 * Golden Rule: Resources are Nouns. Methods are Verbs.
 *
 *   GET    /api/v1/tasks            → list all tasks
 *   GET    /api/v1/tasks/:id        → get one task
 *   POST   /api/v1/tasks            → create a task
 *   PUT    /api/v1/tasks/:id        → replace a task
 *   PATCH  /api/v1/tasks/:id/status → update only the status
 *   DELETE /api/v1/tasks/:id        → remove a task
 *   GET    /api/v1/tasks/stats/summary → aggregate counts
 * ─────────────────────────────────────────────────────────
 */

const express = require('express');
const router = express.Router();

const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  getTaskStats,
} = require('../controllers/taskController');

const {
  validateCreateTask,
  validateUpdateTask,
  validateObjectId,
} = require('../middleware/validateTask');

// ── Static/specific routes BEFORE dynamic :id routes ───────
// (prevents "stats" from ever being interpreted as an :id)
router.get('/stats/summary', getTaskStats);

router
  .route('/')
  .get(getTasks)
  .post(validateCreateTask, createTask);

router
  .route('/:id')
  .get(validateObjectId, getTaskById)
  .put(validateObjectId, validateUpdateTask, updateTask)
  .delete(validateObjectId, deleteTask);

router.patch('/:id/status', validateObjectId, updateTaskStatus);

module.exports = router;
