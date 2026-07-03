import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server as SocketIO } from 'socket.io';

import { connectDB } from './config/database';
import { connectRedis } from './config/redis';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiter } from './middleware/rateLimiter';
import { requestId } from './middleware/requestId';

// Routes
import authRoutes from './routes/auth.routes';
import projectRoutes from './routes/project.routes';
import requirementRoutes from './routes/requirement.routes';
import agentRoutes from './routes/agent.routes';
import proposalRoutes from './routes/proposal.routes';
import documentRoutes from './routes/document.routes';
import analyticsRoutes from './routes/analytics.routes';
import userRoutes from './routes/user.routes';

const app = express();
const httpServer = createServer(app);

// Socket.IO for real-time agent updates
export const io = new SocketIO(httpServer, {
  cors: { origin: process.env.FRONTEND_URL, methods: ['GET', 'POST'] },
});

// ─── Middleware ────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));
app.use(requestId);
app.use(rateLimiter);

// ─── Health Check ─────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'ProposalForge API',
    version: '1.0.0',
  });
});

// ─── API Routes ───────────────────────────────────────────────────
const API = process.env.API_PREFIX || '/api/v1';
app.use(`${API}/auth`, authRoutes);
app.use(`${API}/users`, userRoutes);
app.use(`${API}/projects`, projectRoutes);
app.use(`${API}/requirements`, requirementRoutes);
app.use(`${API}/agents`, agentRoutes);
app.use(`${API}/proposals`, proposalRoutes);
app.use(`${API}/documents`, documentRoutes);
app.use(`${API}/analytics`, analyticsRoutes);

// ─── 404 Handler ──────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ─── Global Error Handler ─────────────────────────────────────────
app.use(errorHandler);

// ─── Socket.IO Events ─────────────────────────────────────────────
io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);

  socket.on('join:project', (projectId: string) => {
    socket.join(`project:${projectId}`);
    logger.info(`Socket ${socket.id} joined project:${projectId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// ─── Bootstrap ────────────────────────────────────────────────────
async function bootstrap() {
  try {
    await connectDB();
    await connectRedis();

    const PORT = process.env.PORT || 4000;
    httpServer.listen(PORT, () => {
      logger.info(`🚀 ProposalForge API running on port ${PORT}`);
      logger.info(`📄 Environment: ${process.env.NODE_ENV}`);
    });
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
}

bootstrap();

export default app;
