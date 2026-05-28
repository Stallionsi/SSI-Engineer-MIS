import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import authRoutes       from './routes/auth.routes.js';
import engineerRoutes   from './routes/engineer.routes.js';
import vendorRoutes     from './routes/vendor.routes.js';
import technologyRoutes from './routes/technology.routes.js';
import uploadRoutes     from './routes/upload.routes.js';
import analyticsRoutes  from './routes/analytics.routes.js';
import userRoutes       from './routes/user.routes.js';
import { errorHandler } from './middleware/error.middleware.js';

// ✅ FIX
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  }));

  app.use(express.json());
  app.use(cookieParser());

  // ✅ static folder
  app.use(express.static(path.join(__dirname, '../public')));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  app.use('/api/engineers', engineerRoutes);
  app.use('/api/vendors', vendorRoutes);
  app.use('/api/technologies', technologyRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/users',     userRoutes);

  // SPA fallback — must come before the 404 handler
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  });

  app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

  app.use(errorHandler);

  return app;
}