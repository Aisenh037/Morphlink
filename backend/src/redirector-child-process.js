// This is a lightweight script designed to be spawned by the main monolith.
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config({ path: './.env' }); // It runs from the context of 'backend'

const { URLModel } = require('./shared/models/url.model');

const app = express();
app.use(cors());

const MONOLITH_URI = process.env.BASEURI;

const redirectHandler = async (req, res) => {
    try {
        const url = await URLModel.findOne({ urlCode: req.params.code });
        if (url) {
            axios.post(`${MONOLITH_URI}/api/analytics/track`, {
                urlCode: req.params.code,
                userAgent: req.get('User-Agent'),
                ipAddress: req.ip
            }).catch(err => console.error("Child Process: Async track failed:", err.message));
            return res.redirect(url.longUrl);
        }
        return res.status(404).send('URL not found');
    } catch (err) {
        return res.status(500).send('Microservice Server Error');
    }
};

app.get('/:code', redirectHandler);

const PORT = 5001;
mongoose.connect(process.env.DB_URL).then(() => {
    console.log('[Child Process] Redirector Microservice connected to DB.');
    app.listen(PORT, () => console.log(`[Child Process] 🚀 Redirector Microservice spawned and listening on port ${PORT}`));
}).catch(err => {
    console.error("[Child Process] DB Connection Error:", err)
    process.exit(1);
});