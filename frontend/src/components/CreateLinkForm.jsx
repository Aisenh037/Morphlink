import React, { useState } from 'react';
import api from '../services/api';

const CreateLinkForm = ({ onLinkCreated }) => {
    const [longUrl, setLongUrl] = useState('');

    const onSubmit = async e => {
        e.preventDefault();
        try {
            await api.post('/links', { longUrl });
            setLongUrl('');
            onLinkCreated(); // Refresh the list of links
        } catch (err) {
            alert('Failed to create link');
            console.error(err);
        }
    };

    return (
        <form onSubmit={onSubmit}>
            <h3>Create New Short Link</h3>
            <input
                type="url"
                name="longUrl"
                value={longUrl}
                onChange={e => setLongUrl(e.target.value)}
                placeholder="Enter your long URL"
                required
            />
            <button type="submit">Shorten</button>
        </form>
    );
};

export default CreateLinkForm;