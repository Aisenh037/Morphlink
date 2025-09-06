import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; // <-- import hook
import './AutopilotDashboard.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const AutopilotDashboard = () => {
    const [status, setStatus] = useState(null);
    const [error, setError] = useState(null);
    const navigate = useNavigate(); // <-- hook for navigation

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/api/status`);
                if (!response.ok) throw new Error('Network response was not ok');
                const data = await response.json();
                setStatus(data);
                setError(null);
            } catch (err) {
                console.error("Failed to fetch autopilot data:", err);
                setError("Could not connect to Mothership Brain. Is the backend running?");
            }
        };

        fetchData();
        const intervalId = setInterval(fetchData, 5000);
        return () => clearInterval(intervalId);
    }, []);

    const getStateClassName = (state) => {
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
                <div className="stat-card">
                    <h3>Last Checked</h3>
                    <p>{status.last_check ? new Date(status.last_check).toLocaleTimeString() : 'N/A'}</p>
                </div>
            </div>

            {/* Back button */}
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
