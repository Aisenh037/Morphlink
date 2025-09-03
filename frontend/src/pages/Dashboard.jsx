import React, { useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import CreateLinkForm from '../components/CreateLinkForm';
import LinkTable from '../components/LinkTable';

const Dashboard = () => {
    const [links, setLinks] = useState([]);
    const { user } = useContext(AuthContext);

    const fetchLinks = async () => {
        try {
            const res = await api.get('/links');
            setLinks(res.data);
        } catch (err) {
            console.error('Error fetching links', err);
        }
    };

    useEffect(() => {
        fetchLinks();
    }, []);

    return (
        <div>
            <h2>Welcome, {user?.name}</h2>
            <CreateLinkForm onLinkCreated={fetchLinks} />
            <LinkTable links={links} />
        </div>
    );
};

export default Dashboard;