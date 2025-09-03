import React, { useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import CreateLinkForm from '../components/CreateLinkForm';
import LinkTable from '../components/LinkTable';

const Dashboard = () => {
    const [links, setLinks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const { user } = useContext(AuthContext);

    const fetchLinks = async () => {
        setIsLoading(true);
        try {
            const res = await api.get('/links');
            setLinks(res.data);
        } catch (err) {
            console.error('Error fetching links', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchLinks();
    }, []);

    return (
        <div>
            <div className="dashboard-header">
                <h2>Welcome, {user?.name || user?.email}</h2>
                <p>Manage your links or create a new one below.</p>
            </div>
            <CreateLinkForm onLinkCreated={fetchLinks} />
            {isLoading ? <p className="centered-message">Loading links...</p> : <LinkTable links={links} />}
        </div>
    );
};
export default Dashboard;