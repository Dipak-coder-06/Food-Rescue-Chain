import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import donationRoutes from './routes/donationRoutes.js';
import { isWithinRadius } from './utils/geo.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = http.createServer(app);
const clientOrigins = (process.env.CLIENT_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173'))
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

if (clientOrigins.length === 0) {
    throw new Error('CLIENT_URL must contain the frontend origin in production.');
}

// Socket.io setup
const io = new SocketIOServer(httpServer, {
    cors: {
        origin: clientOrigins,
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

// Store io instance on app
app.set('io', io);

// Socket connections require the same JWT as protected API routes.
io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        if (!token) return next(new Error('Not authorized'));
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('_id role location locationUpdatedAt');
        if (!user) return next(new Error('Not authorized'));
        socket.data.userId = user._id.toString();
        socket.data.role = user.role;
        socket.data.coordinates = user.location?.coordinates;
        socket.data.hasUpdatedLocation = Boolean(user.locationUpdatedAt);
        socket.data.tokenExpiresAt = decoded.exp * 1000;
        next();
    } catch {
        next(new Error('Not authorized'));
    }
});

// Socket events
io.on('connection', (socket) => {
    console.log(`⚡ Socket connected: ${socket.id}`);
    socket.join(socket.data.role);
    socket.join(`${socket.data.role}:${socket.data.userId}`);
    let disconnectAtExpiry;
    const scheduleExpiryDisconnect = () => {
        const remaining = socket.data.tokenExpiresAt - Date.now();
        if (remaining <= 0) return socket.disconnect(true);
        disconnectAtExpiry = setTimeout(
            scheduleExpiryDisconnect,
            Math.min(remaining, 2_147_000_000)
        );
    };
    scheduleExpiryDisconnect();

    socket.on('disconnect', () => {
        clearTimeout(disconnectAtExpiry);
        console.log(`❌ Socket disconnected: ${socket.id}`);
    });
});

// Middleware
app.use(
    cors({
        origin: clientOrigins,
        credentials: true,
    })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Food Rescue Network API is running 🥗',
        timestamp: new Date().toISOString(),
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Global error:', err.stack);
    const status = err.status || err.statusCode ||
        (err.code === 'LIMIT_FILE_SIZE' ? 413 : err.name === 'MulterError' ? 400 : 500);
    res.status(status).json({
        success: false,
        message: status < 500 ? err.message : 'Internal server error',
    });
});

const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before starting the API.');
}
if (Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
}

await connectDB();
httpServer.listen(PORT, () => {
    console.log(`\n🚀 Food Rescue Network Backend`);
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⚡ Socket.io ready\n`);
});

export default app;
