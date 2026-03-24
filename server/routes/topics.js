const express = require('express');
const router = express.Router();
const { getTopics, getTopicBySlug } = require('../controllers/topicController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', getTopics);
router.get('/:slug', getTopicBySlug);

module.exports = router;
