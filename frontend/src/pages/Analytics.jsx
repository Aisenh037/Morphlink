import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

const Analytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const { urlCode } = useParams();

    useEffect(() => {
        const fetchAnalytics = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/analytics/${urlCode}`);
                setAnalytics(res.data);
            } catch (err) {
                console.error('Error fetching analytics', err);
            } finally {
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, [urlCode]);

    if (loading) return <p className="centered-message">Loading analytics...</p>;
    if (!analytics) return <p className="centered-message">Could not load analytics for this link.</p>;

    return (
        <div>
            <div className="dashboard-header">
                <h2>Link Analytics</h2>
                <p>Showing click data for /{urlCode}</p>
            </div>

            <div className="analytics-grid">
                <div className="stat-card">
                    <h3>Total Clicks</h3>
                    <p>{analytics.totalClicks}</p>
                </div>
                <div className="stat-card">
                    <h3>Short URL</h3>
                    <p><a href={analytics.shortUrl} target="_blank" rel="noopener noreferrer">{analytics.shortUrl.replace(/^https?:\/\//, '')}</a></p>
                </div>
                <div className="stat-card">
                    <h3>Destination</h3>
                    <p><a href={analytics.longUrl} title={analytics.longUrl} target="_blank" rel="noopener noreferrer">{analytics.longUrl.substring(0, 25)}...</a></p>
                </div>
            </div>

            <Link to="/dashboard" style={{color: 'var(--primary-color)'}}>← Back to Dashboard</Link>

            <table className="data-table">
                <thead>
                    <tr>
                        <th>Timestamp</th>
                        <th>IP Address</th>
                        <th>User Agent</th>
                    </tr>
                </thead>
                <tbody>
                    {analytics.clicks.length > 0 ? (
                        analytics.clicks.map(click => (
                            <tr key={click._id}>
                                <td>{new Date(click.timestamp).toLocaleString()}</td>
                                <td><span className="subtle">{click.ipAddress}</span></td>
                                <td><span className="subtle">{click.userAgent}</span></td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="3" className="centered-message">No clicks recorded yet.</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};
export default Analytics;