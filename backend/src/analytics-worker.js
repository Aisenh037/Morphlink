const { Worker } = require('bullmq');
const mongoose = require('mongoose');
require('dotenv').config();

const { AnalyticsModel } = require('./shared/models/analytics.model');

// Connect to the same MongoDB as your main app
mongoose.connect(process.env.DB_URL)
    .then(() => console.log('[Worker] Analytics worker connected to MongoDB.'))
    .catch(err => console.error('[Worker] MongoDB connection error:', err));

// Define the worker
const worker = new Worker('analyticsQueue', async job => {
    try {
        const click = new AnalyticsModel(job.data);
        await click.save();
        console.log(`[Worker] Processed click for urlCode: ${job.data.urlCode}`);
    } catch (error) {
        console.error(`[Worker] Error processing job ${job.id}:`, error);
    }
}, {
    connection: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: process.env.REDIS_PORT || 6379,
    }
});

console.log("🚀 Analytics worker is running and waiting for jobs...");