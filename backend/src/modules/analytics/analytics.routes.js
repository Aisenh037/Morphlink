const express = require('express');
const router = express.Router();
const controller = require('./analytics.controller');
const authMiddleware = require('../auth/auth.middleware');

router.post('/track', controller.trackClick);
router.get('/:urlCode', authMiddleware, controller.getAnalytics);

module.exports = router;