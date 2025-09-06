// --- 1. IMPORTS & CORE SETUP ---
const express = require('express');

const cors = require('cors');
const http = require('http');  
const os = require('os-utils');
const axios = require('axios'); 

const { fork } = require('child_process');
const { WebSocketServer } = require('ws');  

require('dotenv').config();

const connect = require('./src/shared/config/db');
const { SystemStateModel } = require('./src/shared/models/systemState.model');
const { AnalyticsModel } = require('./src/shared/models/analytics.model'); 
const apiKeyRoutes = require('./src/modules/apiKey/apiKey.routes');

// --- 2. EXPRESS APP & SERVER INITIALIZATION ---
const app = express();
const server = http.createServer(app); // --- NEW --- Create an HTTP server from the Express app
const wss = new WebSocketServer({ server }); // --- NEW --- Attach WebSocket server

app.use(cors());
app.use(express.json());

let redirectorChildProcess = null;

//======================================================================//
//                         🚀 AUTOPILOT BRAIN INTEGRATION 🚀             //
//======================================================================//

// --- 3. AUTOPILOT BRAIN: STATE & CONFIGURATION ---
// --- MODIFIED --- This is now just an in-memory cache. The DB is the source of truth.
const systemState = {
    state: "INITIALIZING",
    last_check: null,
    current_traffic: 0
};

const autopilotConfig = {
    threshold: 20, // Clicks/min
    duration: 120, // Seconds
    checkInterval: 15 // Seconds
};

// --- NEW --- WebSocket Broadcasting Function
/**
 * Broadcasts the current system state to all connected WebSocket clients.
 */
const broadcastSystemState = () => {
    const message = JSON.stringify(systemState);
    wss.clients.forEach(client => {
        if (client.readyState === client.OPEN) {
            client.send(message);
        }
    });
    console.log('[WebSocket] Broadcasted state update to clients.');
};

wss.on('connection', (ws) => {
    console.log('[WebSocket] Client connected.');
    // Send the current state immediately upon connection
    ws.send(JSON.stringify(systemState));
    ws.on('close', () => console.log('[WebSocket] Client disconnected.'));
});

// --- 4. AUTOPILOT BRAIN: CORE LOGIC & DECISION LOOP ---

/**
 * --- MODIFIED --- Now updates state in both the local cache and the database.
 * @param {string} newState The new state to set (e.g., "MONITORING", "ESCALATING").
 */
const updateSystemState = async (newState) => {
    systemState.state = newState;
    console.log(`[Brain] State transition -> ${newState}`);
    try {
        await SystemStateModel.findOneAndUpdate(
            { singleton: "morphlink_global_state" },
            { $set: { activeArchitecture: newState, lastStateChange: new Date() } },
            { upsert: true }
        );
        broadcastSystemState(); // --- NEW --- Broadcast update to WebSocket clients
    } catch (error) {
        console.error('[Brain] CRITICAL: Failed to save state to database!', error);
    }
};

const scaleArchitecture = async (command) => {
    try {
        const port = process.env.PORT || 5000;
        // The controller will now handle state updates, so this just triggers the action.
        await axios.post(`http://localhost:${port}/api/internal/set-architecture`, { state: command });
        console.log(`[Brain] Successfully sent command: ${command}`);
    } catch (error) {
        console.error(`[Brain] Failed to send command ${command}:`, error.response ? error.response.data : error.message);
    }
};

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

            // --- State Machine Logic (now uses updateSystemState) ---
            if (currentState === "MONITORING" && isHighTraffic) {
                await updateSystemState("ESCALATING");
                stateTimerStart = Date.now();
            } else if (currentState === "ESCALATING") {
                if (!isHighTraffic) {
                    await updateSystemState("MONITORING");
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    await scaleArchitecture("SCALE_OUT"); 
                    // The controller will set the state to SCALED_OUT upon success
                }
            } else if (currentState === "SCALED_OUT" && !isHighTraffic) {
                await updateSystemState("DEESCALATING");
                stateTimerStart = Date.now();
            } else if (currentState === "DEESCALATING") {
                if (isHighTraffic) {
                    await updateSystemState("SCALED_OUT");
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    await scaleArchitecture("MERGE");
                    // The controller will set the state to MONITORING upon success
                }
            }
            // --- NEW --- Broadcast traffic metrics on every check
            broadcastSystemState(); 
        } catch (error) {
            console.error("[Brain] Error in decision loop:", error);
        } finally {
            setTimeout(loop, autopilotConfig.checkInterval * 1000);
        }
    };
    loop();
};


//======================================================================//
//                         🚀 API ROUTES & MODULES 🚀                     //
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

// --- NEW --- Function to spawn and manage the child process
const spawnRedirector = () => {
    if (redirectorChildProcess) {
        console.log('[Mothership] Spawn request ignored, redirector already running.');
        return;
    }

    console.log("[Mothership] Spawning Redirector child process...");
    redirectorChildProcess = fork('./src/redirector-child-process.js');
    
    // --- NEW --- Listen for unexpected crashes/exits
    redirectorChildProcess.on('exit', (code) => {
        console.error(`[Mothership] Redirector child process exited with code ${code}.`);
        redirectorChildProcess = null; // Clear the process handle
        // Revert state to MONOLITH/MONITORING because the microservice is gone
        updateSystemState("MONITORING"); 
    });

    // --- NEW --- Listen for messages from child (e.g., for graceful shutdown confirmation)
    redirectorChildProcess.on('message', (message) => {
        if (message.status === 'SHUTDOWN_ACK') {
            console.log('[Mothership] Child acknowledged shutdown. Killing process.');
            redirectorChildProcess.kill('SIGKILL'); // Force kill after ack
        }
    });
};

// --- MODIFIED --- Architecture controller is now async and more robust
const architectureController = async (req, res) => {
    const { state } = req.body;

    if (state === "SCALE_OUT") {
        if (redirectorChildProcess) return res.status(400).send("Redirector is already scaled out.");
        
        spawnRedirector();
        await updateSystemState("SCALED_OUT");
        return res.status(200).send("Scaling out initiated.");

    } else if (state === "MERGE") {
        if (!redirectorChildProcess) return res.status(400).send("Redirector is already merged.");

        console.log("[Mothership] Initiating graceful shutdown of Redirector...");
        // --- NEW --- Graceful shutdown message
        redirectorChildProcess.send({ type: 'SHUTDOWN' }); 
        
        // Fallback: Force kill after a timeout if no ack received
        setTimeout(() => {
            if (redirectorChildProcess) {
                console.warn('[Mothership] Shutdown timeout reached. Force killing child process.');
                redirectorChildProcess.kill('SIGKILL');
            }
        }, 5000); // 5-second timeout

        redirectorChildProcess = null;
        await updateSystemState("MONITORING");
        return res.status(200).send("Merge initiated.");

    } else {
        return res.status(400).send("Invalid state command.");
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
const startServer = async () => {
    try {
        await connect();
        console.log('[DB] Connected to MongoDB.');

        // --- MODIFIED --- State Recovery on Startup
        const dbState = await SystemStateModel.findOne({ singleton: "morphlink_global_state" });
        let initialState = "MONITORING";

        if (dbState && (dbState.activeArchitecture === "SCALED_OUT" || dbState.activeArchitecture === "ESCALATING" || dbState.activeArchitecture === "DEESCALATING")) {
            console.log('[Mothership] Previous state was SCALED_OUT. Re-spawning child process...');
            spawnRedirector();
            initialState = "SCALED_OUT"; // Start in this state
        } else {
            console.log('[Mothership] Initializing in MONOLITH mode.');
            initialState = "MONITORING";
        }
        
        // Synchronize the in-memory state and start the brain
        await updateSystemState(initialState);
        decisionLoop();
        console.log("[Brain] Autopilot Brain has been activated.");

        // --- MODIFIED --- Use the http server to listen, not app
        server.listen(PORT, () => {
            console.log(`🚀 Morphlink Mothership running on http://localhost:${PORT}`);
            console.log(`📡 WebSocket server listening on ws://localhost:${PORT}`);
        });

    } catch (error) {
        console.error("❌ Failed to start Mothership:", error);
        process.exit(1);
    }
};

startServer();