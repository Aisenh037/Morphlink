const { URLModel } = require('../../shared/models/url.model');
const { Queue } = require('bullmq');
const Redis = require('redis');

// --- Setup Connections ---
const redisClient = Redis.createClient({
    url: `redis://${process.env.REDIS_HOST || '127.0.0.1'}:${process.env.REDIS_PORT || 6379}`
});
redisClient.on('error', err => console.error('Redis Client Error', err));
redisClient.connect();

const analyticsQueue = new Queue('analyticsQueue', {
    connection: {
        host: process.env.REDIS_HOST || "127.0.0.1",
        port: process.env.REDIS_PORT || 6379,
    }
});

// --- High-Performance Redirect Logic ---
exports.redirect = async (req, res) => {
    const { code } = req.params;
    try {
        // 1. Check the Redis Cache first for speed
        const cachedUrl = await redisClient.get(`url:${code}`);
        if (cachedUrl) {
            // Add to analytics queue (fire-and-forget)
            analyticsQueue.add('logClick', { urlCode: code, userAgent: req.get('User-Agent'), ipAddress: req.ip });
            return res.redirect(cachedUrl);
        }

        // 2. If not in cache, get from MongoDB
        const url = await URLModel.findOne({ urlCode: code });
        if (url) {
            // 3. Save the result to the cache for next time (expires in 1 hour)
            await redisClient.set(`url:${code}`, url.longUrl, { EX: 3600 });
            
            // Add to analytics queue
            analyticsQueue.add('logClick', { urlCode: code, userAgent: req.get('User-Agent'), ipAddress: req.ip });
            return res.redirect(url.longUrl);
        }

        return res.status(404).send('URL not found');
    } catch (err) {
        console.error("Redirect Error:", err);
        return res.status(500).send('Server Error');
    }
};