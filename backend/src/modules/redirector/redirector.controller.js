const { URLModel } = require('../../shared/models/url.model'); // Corrected Path
const axios = require('axios');

const trackClickAsync = (urlCode, req) => {
    try {
        const analyticsEndpoint = 'http://localhost:5000/api/analytics/track';
        axios.post(analyticsEndpoint, {
            urlCode,
            userAgent: req.get('User-Agent'),
            ipAddress: req.ip
        });
    } catch (error) {
        console.error('Failed to track click asynchronously:', error.message);
    }
}

exports.redirect = async (req, res) => {
    try {
        const { code } = req.params;
        const url = await URLModel.findOne({ urlCode: code });
        if (url) {
            trackClickAsync(code, req);
            return res.redirect(url.longUrl);
        } else {
            return res.status(404).json('No URL Found');
        }
    }
    catch (err) {
        console.error(err);
        res.status(500).json('Server Error');
    }
};