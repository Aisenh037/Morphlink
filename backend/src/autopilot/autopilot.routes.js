const express = require('express');
const { AnalyticsModel } = require('../shared/models/analytics.model');
const { getSystemState } = require('./autopilot.service');

const router = express.Router();

router.get("/api/status", (req, res) => {
    res.json(getSystemState());
});

router.get("/api/metrics", async (req, res) => {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    const clicks = await AnalyticsModel.countDocuments({ timestamp: { $gte: oneMinuteAgo } });
    res.json({ clicks_last_minute: clicks });
});

module.exports = router;