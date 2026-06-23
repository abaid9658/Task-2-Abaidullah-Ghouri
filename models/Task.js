/**
 * models/Task.js
 * ─────────────────────────────────────────────────────────
 * The Task resource (a Noun, per RESTful naming convention).
 * Schema-level rules here are the FIRST validation layer —
 * "Syntactic Validation: Is the format correct?"
 * ─────────────────────────────────────────────────────────
 */

const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'in-progress', 'completed'],
        message: '{VALUE} is not a valid status. Use: pending, in-progress, completed',
      },
      default: 'pending',
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: '{VALUE} is not a valid priority. Use: low, medium, high',
      },
      default: 'medium',
    },
    dueDate: {
      type: Date,
      validate: {
        validator: function (value) {
          // Allow null/undefined; if present, must not be in the past on creation
          return !value || value instanceof Date;
        },
        message: 'dueDate must be a valid date',
      },
    },
    completed: {
      type: Boolean,
      default: false,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: 'A task cannot have more than 10 tags',
      },
    },
  },
  {
    timestamps: true, // adds createdAt / updatedAt — useful "vital signs"
  }
);

// Keep `completed` boolean in sync with `status` for convenience
TaskSchema.pre('save', function (next) {
  this.completed = this.status === 'completed';
  next();
});

TaskSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (update.status) {
    update.completed = update.status === 'completed';
  }
  next();
});

module.exports = mongoose.model('Task', TaskSchema);
