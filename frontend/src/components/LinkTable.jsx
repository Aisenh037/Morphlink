import React from 'react';
import { Link } from 'react-router-dom';

const LinkTable = ({ links }) => {
    if (links.length === 0) {
        return <p>You haven't created any links yet.</p>;
    }

    return (
        <table className="link-table">
            <thead>
                <tr>
                    <th>Short URL</th>
                    <th>Original URL</th>
                    <th>Created</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                {links.map(link => (
                    <tr key={link._id}>
                        <td>
                            <a href={link.shortUrl} target="_blank" rel="noopener noreferrer">
                                {link.shortUrl}
                            </a>
                        </td>
                        <td>
                            <a href={link.longUrl} title={link.longUrl} target="_blank" rel="noopener noreferrer">
                                {link.longUrl.substring(0, 50)}...
                            </a>
                        </td>
                        <td>{new Date(link.date).toLocaleDateString()}</td>
                        <td>
                            <Link to={`/analytics/${link.urlCode}`}>
                                View Analytics
                            </Link>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};

export default LinkTable;