// File: backend/src/modules/apiKey/apiKey.routes.js
const express = require('express');
const router = express.Router();
const controller = require('./apiKey.controller');
const auth = require('../auth/auth.middleware');

router.get('/', auth, controller.getApiKey);
router.post('/generate', auth, controller.generateApiKey);

module.exports = router;