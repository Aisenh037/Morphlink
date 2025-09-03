const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config({ path: '../backend/.env' }); // Shares the same config

const { URLModel } = require('../backend/src/shared/models/url.model');
const { SystemStateModel } = require('../backend/src/shared/models/systemState.model');

const app = express();
app.use(cors());

let isServiceActive = false;
const MONOLITH_URI = process.env.BASEURI;

// --- State Checking Logic ---
async function checkSystemState() {
    try {
        const state = await SystemStateModel.findOne({ singleton: "morphlink_global_state" });
        if (state && state.activeArchitecture === "MICROSERVICE") {
            if (!isServiceActive) console.log('[STATUS] State changed to MICROSERVICE. Service is now ACTIVE.');
            isServiceActive = true;
        } else {
            if (isServiceActive) console.log('[STATUS] State changed to MONOLITH. Service is now on STANDBY.');
            isServiceActive = false;
        }
    } catch (error) {
        console.error("Could not check system state:", error.message);
        isServiceActive = false; // Fail safe to inactive
    }
}

// --- High-performance redirection logic (copied from monolith) ---
const redirectHandler = async (req, res) => {
    // Only process requests if this service is designated as active
    if (!isServiceActive) {
        return res.status(503).send('Service on standby. Traffic is being handled by monolith.');
    }
    
    try {
        const url = await URLModel.findOne({ urlCode: req.params.code });
        if (url) {
            // Asynchronously report the click back to the monolith's analytics module
            axios.post(`${MONOLITH_URI}/api/analytics/track`, {
                urlCode: req.params.code,
                userAgent: req.get('User-Agent'),
                ipAddress: req.ip
            }).catch(err => console.error("Async track failed:", err.message));

            return res.redirect(url.longUrl);
        }
        return res.status(404).send('URL not found');
    } catch (err) {
        return res.status(500).send('Server Error');
    }
};

app.get('/:code', redirectHandler);

// --- Server Initialization ---
const PORT = 5001; // Runs on a different port than the monolith
mongoose.connect(process.env.DB_URL)
    .then(() => {
        console.log('Redirector Microservice connected to MongoDB.');
        // Check the state every 5 seconds
        setInterval(checkSystemState, 5000); 
        app.listen(PORT, () => console.log(`🚀 Redirector Microservice listening on port ${PORT}`));
    })
    .catch(err => console.error("DB Connection Error:", err));