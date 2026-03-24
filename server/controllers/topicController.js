const Topic = require('../models/Topic');
const Problem = require('../models/Problem');
const UserProgress = require('../models/UserProgress');

const getTopics = async (req, res, next) => {
  try {
    const [topics, progressAgg] = await req.withBreaker(() =>
      Promise.all([
        Topic.find({ isActive: true }).sort({ order: 1 }).maxTimeMS(5000),
        UserProgress.aggregate([
          { $match: { userId: req.user._id, completed: true } },
          { $group: { _id: '$topicId', completedCount: { $sum: 1 } } },
        ]).option({ maxTimeMS: 5000 }),
      ])
    );

    const progressMap = progressAgg.reduce((acc, p) => {
      acc[p._id.toString()] = p.completedCount;
      return acc;
    }, {});

    const topicsWithProgress = topics.map((topic) => ({
      ...topic.toObject(),
      completedCount: progressMap[topic._id.toString()] || 0,
    }));

    res.json({ success: true, data: { topics: topicsWithProgress } });
  } catch (err) {
    next(err);
  }
};

const getTopicBySlug = async (req, res, next) => {
  try {
    const topic = await req.withBreaker(() =>
      Topic.findOne({ slug: req.params.slug, isActive: true }).maxTimeMS(5000)
    );

    if (!topic) {
      return res.status(404).json({ success: false, message: 'Topic not found' });
    }

    const problems = await req.withBreaker(() =>
      Problem.find({ topicId: topic._id, isActive: true }).sort({ order: 1 }).maxTimeMS(5000)
    );

    const problemIds = problems.map((p) => p._id);

    const userProgress = await req.withBreaker(() =>
      UserProgress.find({ userId: req.user._id, problemId: { $in: problemIds } })
        .select('problemId completed notes')
        .maxTimeMS(5000)
    );

    const progressMap = userProgress.reduce((acc, p) => {
      acc[p.problemId.toString()] = { completed: p.completed, notes: p.notes };
      return acc;
    }, {});

    const problemsWithProgress = problems.map((problem) => ({
      ...problem.toObject(),
      userProgress: progressMap[problem._id.toString()] || { completed: false, notes: '' },
    }));

    res.json({ success: true, data: { topic, problems: problemsWithProgress } });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTopics, getTopicBySlug };
