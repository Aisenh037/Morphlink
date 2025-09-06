// File: backend/src/modules/apiKey/apiKey.controller.js
const { UserModel } = require('../../shared/models/user.model');
const { randomBytes } = require('crypto');

// GET /api/keys
exports.getApiKey = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user.id).select('apiKey');
        res.json({ apiKey: user.apiKey });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};

// POST /api/keys/generate
exports.generateApiKey = async (req, res) => {
    try {
        const newApiKey = randomBytes(20).toString('hex');
        const user = await UserModel.findByIdAndUpdate(
            req.user.id,
            { apiKey: newApiKey },
            { new: true }
        ).select('apiKey');
        res.json({ apiKey: user.apiKey });
    } catch (err) {
        res.status(500).send('Server Error');
    }
};