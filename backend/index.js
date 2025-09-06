// --- 1. IMPORTS & CORE SETUP ---
const express = require('express');
const cors = require('cors');
const http = require('http');
const { fork } = require('child_process');
const axios = require('axios'); 
const { WebSocketServer } = require('ws');
require('dotenv').config();

const connect = require('./src/shared/config/db');
const { SystemStateModel } = require('./src/shared/models/systemState.model');
// We need the Analytics model to check traffic
const { AnalyticsModel } = require('./src/shared/models/analytics.model'); 
const apiKeyRoutes = require('./src/modules/apiKey/apiKey.routes');

// --- 2. EXPRESS APP INITIALIZATION ---
const app = express();
app.use(cors());
app.use(express.json());

let redirectorChildProcess = null; // This will hold our spawned microservice

//======================================================================//
//                                                                      //
//                     🚀 AUTOPILOT BRAIN INTEGRATION 🚀                 //
//                                                                      //
//======================================================================//

// --- 3. AUTOPILOT BRAIN: STATE & CONFIGURATION ---
const systemState = {
    state: "INITIALIZING",
    last_check: null,
    current_traffic: 0
};

const autopilotConfig = {
    threshold: 20, // Clicks/min to trigger high traffic state
    duration: 120, // Seconds of sustained traffic to change architecture
    checkInterval: 15 // Seconds between each traffic check
};

// --- 4. AUTOPILOT BRAIN: CORE LOGIC & DECISION LOOP ---

/**
 * Sends a command to this server's internal API to change the architecture.
 * This is a robust way to ensure the action is handled through the proper channels.
 * @param {('SCALE_OUT'|'MERGE')} command The architectural change to perform.
 */
const scaleArchitecture = async (command) => {
    try {
        const port = process.env.PORT || 5000;
        await axios.post(`http://localhost:${port}/api/internal/set-architecture`, { state: command });
        console.log(`[Brain] Successfully sent command: ${command}`);
    } catch (error) {
        console.error(`[Brain] Failed to send command ${command}:`, error.response ? error.response.data : error.message);
    }
};

/**
 * The main decision loop. Runs continuously in the background to monitor
 * traffic and make scaling decisions.
 */
const decisionLoop = () => {
    let stateTimerStart = 0;

    const loop = async () => {
        try {
            const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
            const clicks = await AnalyticsModel.countDocuments({ timestamp: { $gte: oneMinuteAgo } });

            systemState.current_traffic = clicks;
            systemState.last_check = new Date().toISOString();
            const isHighTraffic = clicks > autopilotConfig.threshold;
            
            const currentState = systemState.state;

            // --- State Machine Logic ---
            if (currentState === "MONITORING" && isHighTraffic) {
                systemState.state = "ESCALATING";
                stateTimerStart = Date.now();
                console.log("[Brain] High traffic detected. State -> ESCALATING.");
            } else if (currentState === "ESCALATING") {
                if (!isHighTraffic) {
                    systemState.state = "MONITORING";
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    await scaleArchitecture("SCALE_OUT");
                    systemState.state = "SCALED_OUT";
                    console.log("[Brain] High traffic sustained. Scaling out. State -> SCALED_OUT.");
                }
            } else if (currentState === "SCALED_OUT" && !isHighTraffic) {
                systemState.state = "DEESCALATING";
                stateTimerStart = Date.now();
                console.log("[Brain] Traffic is now low. State -> DEESCALATING.");
            } else if (currentState === "DEESCALATING") {
                if (isHighTraffic) {
                    systemState.state = "SCALED_OUT";
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    await scaleArchitecture("MERGE");
                    systemState.state = "MONITORING";
                    console.log("[Brain] Low traffic sustained. Merging back. State -> MONITORING.");
                }
            }
        } catch (error) {
            console.error("[Brain] Error in decision loop:", error);
        } finally {
            setTimeout(loop, autopilotConfig.checkInterval * 1000);
        }
    };
    loop(); // Start the loop
};

//======================================================================//
//                                                                      //
//                       🚀 API ROUTES & MODULES 🚀                      //
//                                                                      //
//======================================================================//

// --- 5. LOAD & REGISTER MODULE ROUTES ---
const linkManagerRoutes = require('./src/modules/linkManager/linkManager.routes');
const redirectorRoutes = require('./src/modules/redirector/redirector.routes');
const authRoutes = require('./src/modules/auth/auth.routes');
const analyticsRoutes = require('./src/modules/analytics/analytics.routes');

app.use('/api/keys', apiKeyRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/links', linkManagerRoutes);
app.use('/api/analytics', analyticsRoutes);

// --- 6. AUTOPILOT & INTERNAL CONTROL ENDPOINTS ---
app.get("/api/status", (req, res) => res.json(systemState));
app.get("/api/metrics", async (req, res) => {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
    const clicks = await AnalyticsModel.countDocuments({ timestamp: { $gte: oneMinuteAgo } });
    res.json({ clicks_last_minute: clicks });
});

// This is the original architectureController from your file.
const architectureController = (req, res) => {
    const { state } = req.body;
    if (state === "SCALE_OUT") {
        if (redirectorChildProcess) return res.status(400).send("Redirector is already scaled out.");
        console.log("[Mothership] Spawning Redirector child process...");
        redirectorChildProcess = fork('./src/redirector-child-process.js');
        res.status(200).send("Scaling out initiated.");
    } else if (state === "MERGE") {
        if (!redirectorChildProcess) return res.status(400).send("Redirector is already merged.");
        console.log("[Mothership] Killing Redirector child process...");
        redirectorChildProcess.kill();
        redirectorChildProcess = null;
        res.status(200).send("Merge initiated.");
    } else {
        res.status(400).send("Invalid state command.");
    }
};
app.post('/api/internal/set-architecture', architectureController);

// --- 7. DYNAMIC REDIRECTOR MIDDLEWARE ---
const redirectorActivationMiddleware = (req, res, next) => {
    if (redirectorChildProcess) {
        return res.status(503).send('This service is currently handled by a separate microservice.');
    }
    return redirectorRoutes(req, res, next);
};
app.use('/', redirectorActivationMiddleware);

// --- 8. SERVER INITIALIZATION ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
    try {
        await connect();
        console.log(`🚀 Morphlink Mothership (Monolith) running on http://localhost:${PORT}`);
        
        await SystemStateModel.findOneAndUpdate(
            { singleton: "morphlink_global_state" },
            { $set: { activeArchitecture: "MONOLITH" } },
            { upsert: true, new: true }
        );
        console.log('[Mothership] Initial architecture state set to: MONOLITH');

        // --- ACTIVATE THE AUTOPILOT BRAIN ---
        systemState.state = "MONITORING";
        decisionLoop();
        console.log("[Brain] Autopilot Brain has been activated and is now in MONITORING state.");

    } catch (error) {
        console.error("❌ Failed to start Mothership:", error);
        process.exit(1);
    }
});