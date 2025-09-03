const mongoose = require('mongoose');

const AnalyticsSchema = new mongoose.Schema({
    urlCode: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    userAgent: { type: String },
    ipAddress: { type: String }
});

const AnalyticsModel = mongoose.model('Analytics', AnalyticsSchema);
module.exports = { AnalyticsModel };