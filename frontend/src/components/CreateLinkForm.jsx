import React, { useState } from 'react';
import api from '../services/api';

const CreateLinkForm = ({ onLinkCreated }) => {
    const [longUrl, setLongUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const onSubmit = async e => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await api.post('/links', { longUrl });
            setLongUrl('');
            onLinkCreated(); // Refresh the list of links on the dashboard
        } catch (err) {
            alert('Failed to create link. Please ensure you entered a valid URL.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="form-container" style={{ margin: '2rem 0', textAlign: 'left' }}>
            <form onSubmit={onSubmit}>
                <div className="form-group">
                    <label htmlFor="longUrl">URL to Shorten</label>
                    <input
                        type="url"
                        id="longUrl"
                        name="longUrl"
                        value={longUrl}
                        onChange={e => setLongUrl(e.target.value)}
                        placeholder="https://your-very-long-url.com/goes-here"
                        required
                    />
                </div>
                <button type="submit" className="btn" disabled={isLoading}>
                    {isLoading ? 'Creating...' : 'Create Short Link'}
                </button>
            </form>
        </div>
    );
};

export default CreateLinkForm;