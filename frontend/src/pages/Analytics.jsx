import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { Line } from 'react-chartjs-2';
// 1. IMPORT 'Filler' FROM THE LIBRARY
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';

// 2. REGISTER THE 'Filler' PLUGIN
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const Analytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const { urlCode } = useParams();

    useEffect(() => {
        // ... (fetchAnalytics logic is the same)
        const fetchAnalytics = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/analytics/${urlCode}`);
                setAnalytics(res.data);
            } catch (err) { console.error('Error fetching analytics', err); }
            finally { setLoading(false); }
        };
        fetchAnalytics();
    }, [urlCode]);

    // Function to prepare data for the chart
    const prepareChartData = () => {
        const clicksByDay = {};
        analytics.clicks.forEach(click => {
            const day = new Date(click.timestamp).toLocaleDateString();
            clicksByDay[day] = (clicksByDay[day] || 0) + 1;
        });
        
        const labels = Object.keys(clicksByDay).reverse();
        const data = Object.values(clicksByDay).reverse();

        return {
            labels,
            datasets: [{
                label: 'Clicks per Day',
                data,
                fill: true, // This option will now work correctly
                borderColor: 'var(--primary-color)',
                backgroundColor: 'color-mix(in srgb, var(--primary-color) 20%, transparent)',
                tension: 0.1,
            }],
        };
    };

    if (loading) return <p className="centered-message">Loading analytics...</p>;
    if (!analytics) return <p className="centered-message">Could not load data.</p>;

    return (
        <div>
            {/* ... (header and stat cards are the same) */}
            <div className="dashboard-header"><h2>Link Analytics</h2><p>Showing click data for /{urlCode}</p></div>
            <div className="analytics-grid">
                <div className="stat-card"><h3>Total Clicks</h3><p>{analytics.totalClicks}</p></div>
                <div className="stat-card"><h3>Short URL</h3><p><a href={analytics.shortUrl} target="_blank" rel="noopener noreferrer">{analytics.shortUrl.replace(/^https?:\/\//, '')}</a></p></div>
                <div className="stat-card"><h3>Destination</h3><p><a href={analytics.longUrl} title={analytics.longUrl} target="_blank" rel="noopener noreferrer">{analytics.longUrl.substring(0, 25)}...</a></p></div>
            </div>

            {/* New Chart Component */}
            {analytics.clicks.length > 0 && (
                <div className="stat-card" style={{marginTop: '2rem'}}>
                    <h3>Click History</h3>
                    <Line data={prepareChartData()} />
                </div>
            )}
            
            <Link to="/dashboard" style={{color: 'var(--primary-color)', marginTop: '2rem', display: 'inline-block'}}>← Back to Dashboard</Link>
            
            {/* ... (table is the same) */}
        </div>
    );
};

export default Analytics;