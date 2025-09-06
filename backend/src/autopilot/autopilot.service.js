const { AnalyticsModel } = require('../shared/models/analytics.model');
const architectureManager = require('./architecture.manager');

let wss; // This will hold our WebSocket server

// Function to broadcast the latest state to all connected UI clients
const broadcast = (data) => {
    if (!wss) return;
    const message = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === 1) { // WebSocket.OPEN
            client.send(message);
        }
    });
};

const systemState = { state: "INITIALIZING", last_check: null, current_traffic: 0 };
const autopilotConfig = { threshold: 20, duration: 120, checkInterval: 15 };

const decisionLoop = async () => {
    let stateTimerStart = 0;
    const loop = async () => {
        try {
            const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
            const clicks = await AnalyticsModel.countDocuments({ timestamp: { $gte: oneMinuteAgo } });
            
            let stateChanged = false;
            if (systemState.current_traffic !== clicks) {
                systemState.current_traffic = clicks;
                stateChanged = true;
            }
            systemState.last_check = new Date().toISOString();

            const isHighTraffic = clicks > autopilotConfig.threshold;
            const currentState = systemState.state;

            // --- State Machine Logic ---
            if (currentState === "MONITORING" && isHighTraffic) {
                systemState.state = "ESCALATING";
                stateTimerStart = Date.now();
                console.log("[Brain] State -> ESCALATING.");
                stateChanged = true;
            } else if (currentState === "ESCALATING") {
                if (!isHighTraffic) {
                    systemState.state = "MONITORING";
                    stateChanged = true;
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    architectureManager.scaleOutRedirector();
                    systemState.state = "SCALED_OUT";
                    console.log("[Brain] State -> SCALED_OUT.");
                    stateChanged = true;
                }
            } else if (currentState === "SCALED_OUT" && !isHighTraffic) {
                systemState.state = "DEESCALATING";
                stateTimerStart = Date.now();
                console.log("[Brain] State -> DEESCALATING.");
                stateChanged = true;
            } else if (currentState === "DEESCALATING") {
                if (isHighTraffic) {
                    systemState.state = "SCALED_OUT";
                    stateChanged = true;
                } else if ((Date.now() - stateTimerStart) / 1000 >= autopilotConfig.duration) {
                    architectureManager.mergeRedirector();
                    systemState.state = "MONITORING";
                    console.log("[Brain] State -> MONITORING.");
                    stateChanged = true;
                }
            }
            
            // Only broadcast if the state has actually changed
            if(stateChanged) {
                broadcast({ type: 'stateUpdate', payload: systemState });
            }

        } catch (error) {
            console.error("[Brain] Error in decision loop:", error);
        } finally {
            setTimeout(loop, autopilotConfig.checkInterval * 1000);
        }
    };
    loop();
};

const start = (webSocketServer) => {
    wss = webSocketServer; // Link the WebSocket server to the brain
    systemState.state = "MONITORING";
    decisionLoop();
    console.log("[Brain] Autopilot Brain activated. State -> MONITORING.");
};

const getSystemState = () => systemState;

module.exports = { start, getSystemState };