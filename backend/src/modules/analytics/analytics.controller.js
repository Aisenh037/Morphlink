const { AnalyticsModel } = require('../../shared/models/analytics.model'); // Corrected Path
const { URLModel } = require('../../shared/models/url.model'); // Corrected Path

exports.trackClick = async (req, res) => {
    const { urlCode, userAgent, ipAddress } = req.body;
    if (!urlCode) {
        return res.status(400).json({ error: 'urlCode is required' });
    }
    try {
        const click = new AnalyticsModel({ urlCode, userAgent, ipAddress });
        await click.save();
        res.status(201).send('Tracked');
    } catch (err) {
        res.status(500).send('Server error');
    }
};

exports.getAnalytics = async (req, res) => {
    try {
        const url = await URLModel.findOne({ urlCode: req.params.urlCode });
        if (!url) {
            return res.status(404).json({ error: 'URL not found' });
        }
        if (url.user.toString() !== req.user.id) {
            return res.status(401).json({ error: 'User not authorized' });
        }
        const clicks = await AnalyticsModel.find({ urlCode: req.params.urlCode }).sort({ timestamp: -1 });
        const totalClicks = clicks.length;
        res.json({ longUrl: url.longUrl, shortUrl: url.shortUrl, totalClicks, clicks });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server error');
    }
};