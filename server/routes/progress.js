const express = require('express');
const router = express.Router();
const { body, param, validationResult } = require('express-validator');
const { toggleProgress, getProgressStats, getUserProgress, updateNotes } = require('../controllers/progressController');
const { protect } = require('../middleware/auth');

router.use(protect);

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: errors.array()[0].msg });
  }
  next();
};

// ObjectId format validator — reused on all /:problemId routes
const problemIdParam = param('problemId')
  .isMongoId()
  .withMessage('Invalid problem ID format');

router.get('/', getUserProgress);
router.get('/stats', getProgressStats);

router.post(
  '/:problemId/toggle',
  problemIdParam,
  validate,
  toggleProgress
);

router.put(
  '/:problemId/notes',
  [
    problemIdParam,
    body('notes')
      .optional()
      .isString().withMessage('Notes must be a string')
      .isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters')
      // Strip HTML tags to prevent stored XSS
      .customSanitizer((value) => (value ? value.replace(/<[^>]*>/g, '').trim() : value)),
  ],
  validate,
  updateNotes
);

module.exports = router;
