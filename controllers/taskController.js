/**
 * controllers/taskController.js
 * ─────────────────────────────────────────────────────────
 * The Pulse of the System: IPO Model
 *   Input:   validated request (req.body / req.params / req.query)
 *   Process: the computation — query building, business rules
 *   Output:  the provision — a predictable JSON envelope
 *
 * Core Principle: Control the inputs. Predict the outputs.
 * ─────────────────────────────────────────────────────────
 */

const Task = require('../models/Task');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * @route   GET /api/v1/tasks
 * @desc    Retrieve all tasks (supports filtering, search, pagination)
 * @access  Public
 *
 * Query params:
 *   status     — filter by status (pending | in-progress | completed)
 *   priority   — filter by priority (low | medium | high)
 *   search     — case-insensitive search on title
 *   page       — pagination page (default 1)
 *   limit      — results per page (default 10, max 100)
 *   sort       — e.g. "-createdAt" (newest first) or "dueDate"
 */
const getTasks = asyncHandler(async (req, res) => {
  const { status, priority, search, sort } = req.query;

  // ── Process: build the query from validated/sanitized inputs ──
  const filter = {};
  const VALID_STATUSES = ['pending', 'in-progress', 'completed'];
  const VALID_PRIORITIES = ['low', 'medium', 'high'];

  if (status) {
    if (!VALID_STATUSES.includes(status)) {
      throw ApiError.badRequest(`status must be one of: ${VALID_STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  if (priority) {
    if (!VALID_PRIORITIES.includes(priority)) {
      throw ApiError.badRequest(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
    }
    filter.priority = priority;
  }

  if (search) {
    filter.title = { $regex: search, $options: 'i' };
  }

  // ── Pagination (prevents unbounded queries — resilience) ──
  let page = parseInt(req.query.page, 10) || 1;
  let limit = parseInt(req.query.limit, 10) || 10;
  page = Math.max(page, 1);
  limit = Math.min(Math.max(limit, 1), 100);
  const skip = (page - 1) * limit;

  const sortField = sort || '-createdAt';

  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(sortField).skip(skip).limit(limit),
    Task.countDocuments(filter),
  ]);

  // ── Output: predictable envelope with pagination metadata ──
  return ApiResponse.success(res, 200, tasks, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
  });
});

/**
 * @route   GET /api/v1/tasks/:id
 * @desc    Retrieve a single task by id
 * @access  Public
 */
const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw ApiError.notFound(`Task with id '${req.params.id}' was not found`);
  }

  return ApiResponse.success(res, 200, task);
});

/**
 * @route   POST /api/v1/tasks
 * @desc    Create a new task
 * @access  Public
 */
const createTask = asyncHandler(async (req, res) => {
  const { title, description, status, priority, dueDate, tags } = req.body;

  const task = await Task.create({
    title: title.trim(),
    description,
    status,
    priority,
    dueDate,
    tags,
  });

  // 201 Created — per the spec's "Critical Vocabulary"
  return ApiResponse.success(res, 201, task);
});

/**
 * @route   PUT /api/v1/tasks/:id
 * @desc    Replace/update an existing task
 * @access  Public
 */
const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true, context: 'query' }
  );

  if (!task) {
    throw ApiError.notFound(`Task with id '${req.params.id}' was not found`);
  }

  return ApiResponse.success(res, 200, task);
});

/**
 * @route   PATCH /api/v1/tasks/:id/status
 * @desc    Convenience endpoint to toggle just the status field
 * @access  Public
 */
const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const VALID_STATUSES = ['pending', 'in-progress', 'completed'];

  if (!status || !VALID_STATUSES.includes(status)) {
    throw ApiError.badRequest(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  const task = await Task.findByIdAndUpdate(
    req.params.id,
    { status, completed: status === 'completed' },
    { new: true, runValidators: true }
  );

  if (!task) {
    throw ApiError.notFound(`Task with id '${req.params.id}' was not found`);
  }

  return ApiResponse.success(res, 200, task);
});

/**
 * @route   DELETE /api/v1/tasks/:id
 * @desc    Remove a task
 * @access  Public
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);

  if (!task) {
    throw ApiError.notFound(`Task with id '${req.params.id}' was not found`);
  }

  // 204 No Content — per the spec's "Critical Vocabulary"
  return res.status(204).send();
});

/**
 * @route   GET /api/v1/tasks/stats/summary
 * @desc    Aggregate task counts by status — demonstrates
 *          "Portfolio Impact (Beyond CRUD)" capability
 * @access  Public
 */
const getTaskStats = asyncHandler(async (req, res) => {
  const stats = await Task.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const summary = { pending: 0, 'in-progress': 0, completed: 0, total: 0 };
  stats.forEach((s) => {
    summary[s._id] = s.count;
    summary.total += s.count;
  });

  return ApiResponse.success(res, 200, summary);
});

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  getTaskStats,
};
