import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { isDbConnected } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import businessRoutes from './routes/businessRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import passportRoutes from './routes/passportRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import schemeRoutes from './routes/schemeRoutes.js';
import mentorRoutes from './routes/mentorRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import businessTwinRoutes from './routes/businessTwinRoutes.js';
import loanDecoderRoutes from './routes/loanDecoderRoutes.js';
import fraudShieldRoutes from './routes/fraudShieldRoutes.js';
import communityRoutes from './routes/communityRoutes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set(
    [
      env.clientOrigin,
      'http://localhost:5173',
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : null,
    ].filter(Boolean)
  );

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin) || /\.vercel\.app$/i.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication requests. Please wait a few minutes.' },
  });

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many AI assistant requests. Please pause briefly.' },
  });

  app.get('/api/health', (_req, res) => {
    const dbUp = isDbConnected();
    res.json({
      status: 'ok',
      service: 'HerRise AI API',
      dbConnected: dbUp,
      storageMode: dbUp ? 'mongodb' : 'non-persistent-preview',
      notice: dbUp
        ? 'Connected to MongoDB.'
        : 'Non-Persistent Demo Preview mode (MongoDB unavailable). Changes reset on server restart.',
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/business', businessRoutes);
  app.use('/api/transactions', transactionRoutes);
  app.use('/api/passport', passportRoutes);
  app.use('/api', simulationRoutes);
  app.use('/api/assistant', aiLimiter, assistantRoutes);
  app.use('/api/voice', aiLimiter, voiceRoutes);
  app.use('/api/business-twin', aiLimiter, businessTwinRoutes);
  app.use('/api/loan-decoder', aiLimiter, loanDecoderRoutes);
  app.use('/api/fraud-shield', aiLimiter, fraudShieldRoutes);
  app.use('/api/community', communityRoutes);
  app.use('/api', schemeRoutes);
  app.use('/api', mentorRoutes);
  app.use('/api', adminRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(errorHandler);
  return app;
}
