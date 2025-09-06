const express = require('express');
const router = express.Router();
const controller = require('./linkManager.controller');
const authMiddleware = require('../auth/auth.middleware');

router.post('/', authMiddleware, controller.createShortLink);
router.get('/', authMiddleware, controller.getLinks);
router.put('/:id', authMiddleware, controller.updateLink);

module.exports = router;