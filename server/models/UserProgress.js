const mongoose = require('mongoose');

const userProgressSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
    topicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
      required: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Unique constraint: one progress record per user per problem
userProgressSchema.index({ userId: 1, problemId: 1 }, { unique: true });

// Index for fetching all progress for a user efficiently
userProgressSchema.index({ userId: 1, topicId: 1 });
userProgressSchema.index({ userId: 1, completed: 1 });

module.exports = mongoose.model('UserProgress', userProgressSchema);
