const express = require('express');
const cors = require('cors');
const connect = require('./src/shared/config/db');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// --- Load Module Routes ---
const linkManagerRoutes = require('./src/modules/linkManager/linkManager.routes');
const redirectorRoutes = require('./src/modules/redirector/redirector.routes');
const authRoutes = require('./src/modules/auth/auth.routes');
const analyticsRoutes = require('./src/modules/analytics/analytics.routes');

// --- Register Module Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/links', linkManagerRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/', redirectorRoutes);

// --- Server Initialization ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
    try {
        await connect();
        console.log(`🚀 Morphlink server is running on http://localhost:${PORT}`);
    } catch (error) {
        console.error("Failed to connect to the database", error);
        process.exit(1);
    }
});