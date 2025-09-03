const express = require('express');
const cors = require('cors');
const { fork } = require('child_process'); // For spawning microservice
const connect = require('./src/shared/config/db'); // <-- CORRECTED PATH
const { SystemStateModel } = require('./src/shared/models/systemState.model'); // <-- CORRECTED PATH
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

let redirectorChildProcess = null; // This will hold our spawned microservice

// --- Internal API for the Brain to control the architecture ---
const architectureController = async (req, res) => {
    const { state } = req.body; // Expects "SCALE_OUT" or "MERGE"
    
    if (state === "SCALE_OUT") {
        if (redirectorChildProcess) {
            return res.status(400).send("Redirector is already scaled out.");
        }
        console.log("[Mothership] Received command to SCALE OUT. Spawning child process...");
        redirectorChildProcess = fork('./src/redirector-child-process.js');
        res.status(200).send("Scaling out initiated.");

    } else if (state === "MERGE") {
        if (!redirectorChildProcess) {
            return res.status(400).send("Redirector is already merged.");
        }
        console.log("[Mothership] Received command to MERGE. Killing child process...");
        redirectorChildProcess.kill();
        redirectorChildProcess = null;
        res.status(200).send("Merge initiated.");
    } else {
        res.status(400).send("Invalid state command.");
    }
};

// --- Load Module Routes ---
const linkManagerRoutes = require('./src/modules/linkManager/linkManager.routes');  
const redirectorRoutes = require('./src/modules/redirector/redirector.routes');  
const authRoutes = require('./src/modules/auth/auth.routes');                 
const analyticsRoutes = require('./src/modules/analytics/analytics.routes');    

// --- Register Module Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/links', linkManagerRoutes);
app.use('/api/analytics', analyticsRoutes);
app.post('/api/internal/set-architecture', architectureController); // The Brain's control endpoint

// Middleware to conditionally activate/deactivate the redirector
const redirectorActivationMiddleware = (req, res, next) => {
    if (redirectorChildProcess) {
        return res.status(503).send('This service is currently handled by a separate microservice.');
    }
    return redirectorRoutes(req, res, next);
};
app.use('/', redirectorActivationMiddleware);

// --- Server Initialization ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
    try {
        await connect();
        console.log(`🚀 Morphlink Mothership (Monolith) running on http://localhost:${PORT}`);
        // Ensure the default state in the DB is MONOLITH on startup
        const state = await SystemStateModel.findOneAndUpdate(
            { singleton: "morphlink_global_state" },
            { $set: { activeArchitecture: "MONOLITH" } },
            { upsert: true, new: true }
        );
        console.log(`Initial architecture state set to: ${state.activeArchitecture}`);
    } catch (error) {
        console.error("Failed to start monolith:", error);
        process.exit(1);
    }
});