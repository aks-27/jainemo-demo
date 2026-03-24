const UserProgress = require('../models/UserProgress');
const Problem = require('../models/Problem');

// @desc    Toggle problem completion
// @route   POST /api/progress/:problemId/toggle
// @access  Private
const toggleProgress = async (req, res, next) => {
  try {
    const { problemId } = req.params;

    // Wrap DB calls in circuit breaker so a down DB fails fast
    const problem = await req.withBreaker(() =>
      Problem.findById(problemId).maxTimeMS(5000)
    );

    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    let progress = await req.withBreaker(() =>
      UserProgress.findOne({ userId: req.user._id, problemId }).maxTimeMS(5000)
    );

    if (progress) {
      progress.completed = !progress.completed;
      progress.completedAt = progress.completed ? new Date() : null;
      await req.withBreaker(() => progress.save());
    } else {
      progress = await req.withBreaker(() =>
        UserProgress.create({
          userId: req.user._id,
          problemId,
          topicId: problem.topicId,
          completed: true,
          completedAt: new Date(),
        })
      );
    }

    res.json({
      success: true,
      data: {
        problemId,
        completed: progress.completed,
        completedAt: progress.completedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's full progress stats (with difficulty breakdown)
// @route   GET /api/progress/stats
// @access  Private
const getProgressStats = async (req, res, next) => {
  try {
    const [stats, difficultyStats] = await req.withBreaker(() =>
      Promise.all([
        UserProgress.aggregate([
          { $match: { userId: req.user._id } },
          { $group: { _id: '$completed', count: { $sum: 1 } } },
        ]).option({ maxTimeMS: 8000 }),

        UserProgress.aggregate([
          { $match: { userId: req.user._id, completed: true } },
          {
            $lookup: {
              from: 'problems',
              localField: 'problemId',
              foreignField: '_id',
              as: 'problem',
            },
          },
          { $unwind: '$problem' },
          { $group: { _id: '$problem.difficulty', count: { $sum: 1 } } },
        ]).option({ maxTimeMS: 8000 }),
      ])
    );

    const totalCompleted = stats.find((s) => s._id === true)?.count || 0;
    const totalAttempted = stats.reduce((sum, s) => sum + s.count, 0);

    res.json({
      success: true,
      data: {
        totalCompleted,
        totalAttempted,
        difficultyBreakdown: difficultyStats.reduce((acc, d) => {
          acc[d._id] = d.count;
          return acc;
        }, {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all progress for current user (for hydrating frontend state)
// @route   GET /api/progress
// @access  Private
const getUserProgress = async (req, res, next) => {
  try {
    const progress = await req.withBreaker(() =>
      UserProgress.find({ userId: req.user._id })
        .select('problemId topicId completed completedAt notes')
        .maxTimeMS(8000)
        .lean()
    );

    // Return as a map for O(1) lookup on frontend
    const progressMap = progress.reduce((acc, p) => {
      acc[p.problemId.toString()] = {
        completed: p.completed,
        completedAt: p.completedAt,
        notes: p.notes,
      };
      return acc;
    }, {});

    res.json({ success: true, data: { progress: progressMap } });
  } catch (error) {
    next(error);
  }
};

// @desc    Update notes for a problem
// @route   PUT /api/progress/:problemId/notes
// @access  Private
const updateNotes = async (req, res, next) => {
  try {
    const { problemId } = req.params;
    // notes is already sanitized (HTML stripped) by route-level validator
    const { notes } = req.body;

    const problem = await req.withBreaker(() =>
      Problem.findById(problemId).maxTimeMS(5000)
    );

    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    const progress = await req.withBreaker(() =>
      UserProgress.findOneAndUpdate(
        { userId: req.user._id, problemId },
        { notes, topicId: problem.topicId },
        { upsert: true, new: true, maxTimeMS: 5000 }
      )
    );

    res.json({ success: true, data: { notes: progress.notes } });
  } catch (error) {
    next(error);
  }
};

module.exports = { toggleProgress, getProgressStats, getUserProgress, updateNotes };
