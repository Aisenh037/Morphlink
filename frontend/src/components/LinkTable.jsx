import React from 'react';
import { Link } from 'react-router-dom';

const LinkTable = ({ links }) => {
    return (
        <div className="link-table">
            <h3>Your Links</h3>
            <table>
                <thead>
                    <tr>
                        <th>Short URL</th>
                        <th>Original URL</th>
                        <th>Analytics</th>
                    </tr>
                </thead>
                <tbody>
                    {links.map(link => (
                        <tr key={link._id}>
                            <td><a href={link.shortUrl} target="_blank" rel="noopener noreferrer">{link.shortUrl}</a></td>
                            <td>{link.longUrl}</td>
                            <td><Link to={`/analytics/${link.urlCode}`}>View Clicks</Link></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default LinkTable;