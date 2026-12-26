import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import type { Config } from './config.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import { auditRoutes } from './routes/audit.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { campaignRoutes } from './routes/campaign.routes.js';
import { cityRoutes } from './routes/city.routes.js';
import { reportRoutes } from './routes/report.routes.js';
import { statsRoutes } from './routes/stats.routes.js';

/** Builds the app without starting a server, so tests can load it directly. */
export function createApp(config: Config) {
  const app = express();
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet());
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (_req, res) => {
    const ready = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
  });
  app.use('/api/auth', authRoutes(config));

  // Everything below this line needs a valid token.
  app.use('/api', requireAuth(config.JWT_SECRET));
  app.use('/api/cities', cityRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/audit-logs', requireRole('admin'), auditRoutes);
  app.use('/api/campaigns', requireRole('admin'), campaignRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
