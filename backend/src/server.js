import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import User from './models/User.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProduction = process.env.NODE_ENV === 'production';
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',').map((origin) => origin.trim()).filter(Boolean);

if (isProduction && (!process.env.MONGO_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || !process.env.CLIENT_URL)) {
    throw new Error('Production requires MONGO_URI, CLIENT_URL, and a JWT_SECRET of at least 32 characters.');
}
if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before starting the API.');
}

const app = express();
const httpServer = http.createServer(app);

// Socket.io setup
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: allowedOrigins,
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

// Store io instance on app
app.set('io', io);

// Authenticate sockets and restrict them to role and user channels. Clients
// cannot choose arbitrary room names or receive another user's private events.
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error('Authentication required'));
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('_id role');
        if (!user) return next(new Error('Authentication required'));
        socket.data.user = { id: String(user._id), role: user.role };
        next();
    } catch {
        next(new Error('Authentication required'));
    }
});

io.on('connection', (socket) => {
    socket.join(`role:${socket.data.user.role}`);
    socket.join(`user:${socket.data.user.id}`);
});

// Middleware
app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (isProduction) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);

// Health check
app.get('/api/health', (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({
        success: ready,
        message: 'Food Rescue Network API is running 🥗',
        database: ready ? 'connected' : 'unavailable',
        timestamp: new Date().toISOString(),
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') err.status = 413;
    if (err.status >= 500 || !err.status) console.error('Global error:', err.stack || err.message);
    res.status(err.status || 500).json({
        success: false,
        message: err.status && err.status < 500 ? err.message : 'Internal server error',
    });
});

const PORT = process.env.PORT || 5000;
await connectDB();
httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🚀 Food Rescue Network Backend`);
    console.log(`📡 Listening on port ${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⚡ Socket.io ready\n`);
});

const shutdown = (signal) => {
    console.log(`${signal} received; shutting down cleanly.`);
    httpServer.close(async () => {
        io.close();
        await mongoose.disconnect();
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
};

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

export default app;
