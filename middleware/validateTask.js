/**
 * middleware/validateTask.js
 * ─────────────────────────────────────────────────────────
 * "Never Trust the Client." — The Gatekeeper Rule.
 *
 * This is the SECOND validation layer (Semantic Validation):
 * confirms the request represents a logically valid operation
 * BEFORE it ever touches the database. Mongoose schema rules
 * (models/Task.js) are the first/syntactic layer; this is the
 * route-level semantic gate that runs first and fails fast
 * with a clean 400, instead of letting a malformed request
 * fall through to a confusing Mongoose ValidationError.
 * ─────────────────────────────────────────────────────────
 */

const ApiError = require('../utils/ApiError');

const VALID_STATUSES = ['pending', 'in-progress', 'completed'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

/**
 * Validates the body of a CREATE (POST) request.
 */
function validateCreateTask(req, res, next) {
  const { title, status, priority, dueDate, tags } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    errors.push('title is required and must be at least 3 characters long');
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
  }

  if (dueDate !== undefined && dueDate !== null && isNaN(Date.parse(dueDate))) {
    errors.push('dueDate must be a valid ISO date string');
  }

  if (tags !== undefined && !Array.isArray(tags)) {
    errors.push('tags must be an array of strings');
  }

  if (errors.length > 0) {
    const err = ApiError.badRequest('Validation failed', 'VALIDATION_ERROR');
    err.details = errors;
    return next(err);
  }

  next();
}

/**
 * Validates the body of an UPDATE (PUT/PATCH) request.
 * Unlike create, all fields are optional — but if present,
 * they must still be semantically valid.
 */
function validateUpdateTask(req, res, next) {
  const { title, status, priority, dueDate, tags } = req.body;
  const errors = [];

  if (Object.keys(req.body).length === 0) {
    errors.push('Request body cannot be empty for an update');
  }

  if (title !== undefined && (typeof title !== 'string' || title.trim().length < 3)) {
    errors.push('title must be at least 3 characters long');
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
    errors.push(`priority must be one of: ${VALID_PRIORITIES.join(', ')}`);
  }

  if (dueDate !== undefined && dueDate !== null && isNaN(Date.parse(dueDate))) {
    errors.push('dueDate must be a valid ISO date string');
  }

  if (tags !== undefined && !Array.isArray(tags)) {
    errors.push('tags must be an array of strings');
  }

  if (errors.length > 0) {
    const err = ApiError.badRequest('Validation failed', 'VALIDATION_ERROR');
    err.details = errors;
    return next(err);
  }

  next();
}

/**
 * Validates that :id route params look like a Mongo ObjectId
 * BEFORE hitting the database — prevents a noisy CastError
 * from leaking an ugly 500 instead of a clean 400.
 */
function validateObjectId(req, res, next) {
  const { id } = req.params;
  const isValidObjectId = /^[0-9a-fA-F]{24}$/.test(id);

  if (!isValidObjectId) {
    return next(ApiError.badRequest(`'${id}' is not a valid task id`, 'INVALID_ID'));
  }

  next();
}

module.exports = {
  validateCreateTask,
  validateUpdateTask,
  validateObjectId,
};
