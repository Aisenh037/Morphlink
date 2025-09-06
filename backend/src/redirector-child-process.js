// This is an example child process. Adapt it to your actual file.
const express = require('express');
const http = require('http');
const connect = require('./shared/config/db'); 
const redirectorRoutes = require('./modules/redirector/redirector.routes');

const app = express();
const server = http.createServer(app);

// --- NEW --- Graceful Shutdown Logic
process.on('message', (message) => {
    if (message.type === 'SHUTDOWN') {
        console.log('[Redirector-Child] Received shutdown signal. Closing server.');
        // Notify parent that we got the message
        process.send({ status: 'SHUTDOWN_ACK' }); 

        server.close(() => {
            console.log('[Redirector-Child] Server closed. Exiting process.');
            process.exit(0); // Exit cleanly
        });

        // If the server hasn't closed in 4 seconds, force exit
        setTimeout(() => {
            console.error('[Redirector-Child] Could not close connections in time, forcing exit.');
            process.exit(1);
        }, 4000);
    }
});

app.use('/', redirectorRoutes);

const PORT = process.env.REDIRECTOR_PORT || 5001;

const start = async () => {
    try {
        await connect();
        console.log('[Redirector-Child] DB Connected.');
        server.listen(PORT, () => {
            console.log(`🚀 Redirector Microservice running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('❌ Failed to start Redirector Microservice:', error);
        process.exit(1);
    }
};

start();