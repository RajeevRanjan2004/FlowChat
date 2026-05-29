import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import { initSocket } from './socket/index.js';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import chatRoutes from './routes/chats.js';
import messageRoutes from './routes/messages.js';
import friendRoutes from './routes/friends.js';
import notificationRoutes from './routes/notifications.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const server = http.createServer(app);

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const devOrigins = ['http://localhost:5173', 'http://localhost:5000'];
const allowedOrigins = process.env.NODE_ENV === 'production' ? configuredOrigins : [...configuredOrigins, ...devOrigins];
const allowOrigin = (origin, callback) => {
  // Allow if no origin, or if allowedOrigins is empty (fallback), or if origin is in list
  if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error('Not allowed by CORS'));
};

const io = new Server(server, {
  cors: {
    origin: allowOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.use(
  cors({
    origin: allowOrigin,
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/notifications', notificationRoutes);


app.get('/api/health', (_req, res) => res.json({ ok: true }));

const frontendDist = path.join(__dirname, '../../frontend/dist');
if (fs.existsSync(path.join(frontendDist, 'index.html'))) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('html').send('<h1>ChatFlow API</h1><p>Backend is running. Build the frontend for the full app.</p>');
  });
}

initSocket(io);
app.set('io', io);

const PORT = Number(process.env.PORT) || 5000; // default API port
let isShuttingDown = false;

const startServer = () =>
  new Promise((resolve, reject) => {
    const onListening = () => {
      server.off('error', onError);
      console.log(`Server running on http://localhost:${PORT}`);
      resolve();
    };

    const onError = (err) => {
      server.off('error', onError);
      if (err.code === 'EADDRINUSE') {
        console.error(`\nPort ${PORT} is already in use.`);
        console.error('Run in PowerShell:');
        console.error(`  netstat -ano | findstr :${PORT}`);
        console.error('  taskkill /PID <pid> /F\n');
        console.error('Or set PORT=5001 in server/.env and restart.\n');
      } else {
        console.error('Server error:', err.message);
      }
      reject(err);
    };

    server.once('error', onError);
    server.listen(PORT, onListening);
  });

const shutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`\n${signal} — shutting down...`);

  await new Promise((resolve) => {
    server.close(() => resolve());
    io.close(() => resolve());
    setTimeout(resolve, 2000);
  });

  try {
    await mongoose.connection.close();
  } catch {
    /* ignore */
  }

  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

connectDB()
  .then(startServer)
  .catch((err) => {
    console.error('Startup failed:', err.message);
    if (err.message?.includes('querySrv')) {
      console.error('Tip: set MONGODB_URI_DIRECT in server/.env');
    }
    process.exit(1);
  });
