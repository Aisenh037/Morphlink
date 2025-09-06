// client/src/components/LinkTable.jsx

import React, { useState } from 'react'; // *** 1. THE FIX: Import useState from React ***
import { Link } from 'react-router-dom';
import QRCodeModal from './QRCodeModal';  
import './LinkTable.css';  

const LinkTable = ({ links }) => {
    const [modalUrl, setModalUrl] = useState(null); // State to control the modal

    if (links.length === 0) {
        return <p className="centered-message">You haven't created any links yet.</p>;
    }

    return (
        <>
            {/* The Modal component is here, but hidden until modalUrl is set */}
            {modalUrl && <QRCodeModal url={modalUrl} onClose={() => setModalUrl(null)} />}

            <table className="data-table">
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
                                    {link.shortUrl.replace(/^https?:\/\//, '')}
                                </a>
                            </td>
                            <td>
                                <span className="subtle" title={link.longUrl}>
                                    {link.longUrl.substring(0, 40)}...
                                </span>
                            </td>
                            <td>{new Date(link.date).toLocaleDateString()}</td>
                            <td className="actions-cell">
                                <Link to={`/analytics/${link.urlCode}`}>Analytics</Link>
                                {/* 2. FEATURE: Add a button to open the QR Code modal */}
                                <button className="btn-action" onClick={() => setModalUrl(link.shortUrl)}>
                                    QR Code
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </>
    );
};

export default LinkTable;