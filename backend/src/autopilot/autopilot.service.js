const { SystemStateModel } = require('../../shared/models/systemState.model');
const { AnalyticsModel } = require('../../shared/models/analytics.model');
const architectureManager = require('./architecture.manager');
const os = require('os-utils');

let wss; // WebSocket server instance

const systemState = {
    state: "INITIALIZING",
    last_check: null,
    current_traffic: 0,
    hottestLink: { urlCode: 'N/A', clicks: 0 },
    cpuUsage: "0%",
    memoryUsage: "0 MB"
};

const autopilotConfig = {
    // MODIFIED: Threshold is now for a single link
    threshold: 15, // Clicks/min on a single link to trigger
    duration: 60,  // Seconds of sustained traffic
    checkInterval: 10 // Seconds
};

const broadcastSystemState = () => {
    if (wss) {
        const message = JSON.stringify(systemState);
        wss.clients.forEach(client => {
            if (client.readyState === 1) client.send(message); // 1 = OPEN
        });
    }
};

const updateSystemState = async (newState) => {
    systemState.state = newState;
    console.log(`[Brain] State transition -> ${newState}`);
    await SystemStateModel.findOneAndUpdate(
        { singleton: "morphlink_global_state" },
        { $set: { activeArchitecture: newState, lastStateChange: new Date() } },
        { upsert: true }
    );
    broadcastSystemState();
};

const decisionLoop = () => {
    let stateTimerStart = 0;

    const loop = async () => {
        try {
            // --- NEW: Advanced Trigger Logic ---
            const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
            const trafficAnalysis = await AnalyticsModel.aggregate([
                { $match: { timestamp: { $gte: oneMinuteAgo } } },
                { $group: { _id: "$urlCode", clicks: { $sum: 1 } } },
                { $sort: { clicks: -1 } },
                { $limit: 1 }
            ]);

            const hottestLink = trafficAnalysis[0] || { _id: 'N/A', clicks: 0 };
            systemState.hottestLink = { urlCode: hottestLink._id, clicks: hottestLink.clicks };
            
            const totalClicks = await AnalyticsModel.countDocuments({ timestamp: { $gte: oneMinuteAgo } });
            systemState.current_traffic = totalClicks;
            
            // Update health metrics
            os.cpuUsage(cpuPercent => { systemState.cpuUsage = `${(cpuPercent * 100).toFixed(1)}%`; });
            systemState.memoryUsage = `${(process.memoryUsage().rss / 1024 / 1024).toFixed(1)} MB`;
            systemState.last_check = new Date().toISOString();

            const isHighTraffic = hottestLink.clicks > autopilotConfig.threshold;
            const currentState = systemState.state;

            // --- State Machine (Now uses the manager) ---
            if (currentState === "MONITORING" && isHighTraffic) {
                await updateSystemState("ESCALATING");
                stateTimerStart = Date.now();
            } else if (currentState === "ESCALATING") {
                if (!isHighTraffic) {
                    await updateSystemState("MONITORING");
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    if (architectureManager.scaleOut(() => updateSystemState("MONITORING"))) {
                        await updateSystemState("SCALED_OUT");
                    }
                }
            } else if (currentState === "SCALED_OUT" && !isHighTraffic) {
                await updateSystemState("DEESCALATING");
                stateTimerStart = Date.now();
            } else if (currentState === "DEESCALATING") {
                if (isHighTraffic) {
                    await updateSystemState("SCALED_OUT");
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    if (architectureManager.merge()) {
                        await updateSystemState("MONITORING");
                    }
                }
            }
            broadcastSystemState();
        } catch (error) {
            console.error("[Brain] Error in decision loop:", error);
        } finally {
            setTimeout(loop, autopilotConfig.checkInterval * 1000);
        }
    };
    loop();
};

const start = async (webSocketServer) => {
    wss = webSocketServer;
    
    // Recover state on startup
    const dbState = await SystemStateModel.findOne({ singleton: "morphlink_global_state" });
    let initialState = "MONITORING";
    if (dbState && ["SCALED_OUT", "ESCALATING", "DEESCALATING"].includes(dbState.activeArchitecture)) {
        console.log('[Brain] Recovering SCALED_OUT state...');
        architectureManager.scaleOut(() => updateSystemState("MONITORING"));
        initialState = "SCALED_OUT";
    }
    
    await updateSystemState(initialState);
    decisionLoop();
    console.log("[Brain] Autopilot Brain has been activated.");
};

const getSystemState = () => systemState;

module.exports = { start, getSystemState };