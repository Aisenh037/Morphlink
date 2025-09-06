import React from 'react';
import QRCode from 'react-qr-code'; 
import './QRCodeModal.css';

const QRCodeModal = ({ url, onClose }) => {
    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <h3>QR Code for your Link</h3>
                <div className="qr-code-container">
                    <QRCode value={url} size={256} />
                </div>
                <p>{url}</p>
                <button className="btn-primary" onClick={onClose}>Close</button>
            </div>
        </div>
    );
};

export default QRCodeModal;