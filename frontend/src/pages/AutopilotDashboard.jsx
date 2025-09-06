// client/src/pages/AutopilotDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './AutopilotDashboard.css';

// --- MODIFIED --- Use WebSocket URL
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

const AutopilotDashboard = () => {
    const [status, setStatus] = useState(null);
    const [error, setError] = useState(null);
    const navigate = useNavigate();

    // --- NEW: WebSocket Logic ---
    useEffect(() => {
        const socket = new WebSocket(WS_URL);

        socket.onopen = () => {
            console.log('WebSocket connection established.');
            setError(null);
        };

        // Listen for messages from the server
        socket.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setStatus(data);
        };

        socket.onerror = () => {
            console.error("WebSocket connection error.");
            setError("Could not connect to Mothership Brain. Is the backend running?");
        };

        socket.onclose = () => {
            console.log('WebSocket connection closed.');
        };

        // Cleanup function: close the socket when the component unmounts
        return () => {
            socket.close();
        };
    }, []); // Empty dependency array ensures this runs only once on mount

    const getStateClassName = (state) => {
        // ... (this function remains the same)
        switch (state) {
            case 'MONITORING': return 'monitoring';
            case 'ESCALATING': return 'escalating';
            case 'SCALED_OUT': return 'scaled-out';
            case 'DEESCALATING': return 'deescalating';
            default: return 'initializing';
        }
    };

    if (error) {
        return <p className="centered-message error-message">{error}</p>;
    }

    if (!status) {
        return <p className="centered-message">Connecting to Autopilot Brain...</p>;
    }

    return (
        <div className="autopilot-dashboard">
            <div className="dashboard-header">
                <h2>Autopilot Brain Status</h2>
                <p>Live metrics and state for the auto-scaling controller.</p>
            </div>

            {/* --- MODIFIED: The grid now includes CPU and Memory --- */}
            <div className="autopilot-grid">
                <div className="stat-card">
                    <h3>Current State</h3>
                    <p className={`state-badge ${getStateClassName(status.state)}`}>
                        {status.state}
                    </p>
                </div>
                <div className="stat-card">
                    <h3>Current Traffic</h3>
                    <p className="traffic-metric">
                        {status.current_traffic} <span>clicks/min</span>
                    </p>
                </div>
                
                {/* --- NEW: CPU Usage Card --- */}
                <div className="stat-card">
                    <h3>CPU Usage</h3>
                    <p className="health-metric">{status.cpuUsage || 'N/A'}</p>
                </div>

                {/* --- NEW: Memory Usage Card --- */}
                <div className="stat-card">
                    <h3>Memory Usage</h3>
                    <p className="health-metric">{status.memoryUsage || 'N/A'}</p>
                </div>

                <div className="stat-card">
                    <h3>Last Checked</h3>
                    <p>{status.last_check ? new Date(status.last_check).toLocaleTimeString() : 'N/A'}</p>
                </div>
            </div>

            <div className="back-button-container">
                <button 
                    className="back-button"
                    onClick={() => navigate('/dashboard')}
                >
                    ← Back to Dashboard
                </button>
            </div>
        </div>
    );
};

export default AutopilotDashboard;