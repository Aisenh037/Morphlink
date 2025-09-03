import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';

const Analytics = () => {
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const { urlCode } = useParams();

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const res = await api.get(`/analytics/${urlCode}`);
                setAnalytics(res.data);
                setLoading(false);
            } catch (err) {
                console.error('Error fetching analytics', err);
                setLoading(false);
            }
        };
        fetchAnalytics();
    }, [urlCode]);

    if (loading) return <p>Loading analytics...</p>;
    if (!analytics) return <p>Could not load analytics for this link.</p>;

    return (
        <div>
            <h2>Analytics for {analytics.shortUrl}</h2>
            <p><strong>Original URL:</strong> <a href={analytics.longUrl}>{analytics.longUrl}</a></p>
            <h3>Total Clicks: {analytics.totalClicks}</h3>
            <table className="analytics-table">
                <thead>
                    <tr>
                        <th>Timestamp</th>
                        <th>IP Address</th>
                        <th>User Agent</th>
                    </tr>
                </thead>
                <tbody>
                    {analytics.clicks.map(click => (
                        <tr key={click._id}>
                            <td>{new Date(click.timestamp).toLocaleString()}</td>
                            <td>{click.ipAddress}</td>
                            <td>{click.userAgent}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default Analytics;