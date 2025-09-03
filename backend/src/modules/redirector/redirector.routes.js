const express = require('express');
const router = express.Router();
const controller = require('./redirector.controller');

router.get('/:code', controller.redirect);

module.exports = router;