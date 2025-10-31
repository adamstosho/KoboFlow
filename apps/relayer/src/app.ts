import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import config from './config/index.js';
import { loggerStream } from './utils/logger.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import voucherRoutes from './routes/voucher.routes.js';
import healthRoutes from './routes/health.routes.js';

export function createApp(): Express {
  const app = express();

  // Security middleware
  app.use(helmet());
  
  // CORS configuration
  app.use(
    cors({
      origin: config.server.env === 'production' 
        ? ['https://your-domain.com'] // Update with your domain
        : '*',
      credentials: true,
    })
  );

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Logging middleware
  app.use(
    morgan(
      config.server.env === 'production'
        ? ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time ms'
        : 'dev',
      { stream: loggerStream }
    )
  );

  // Health check routes (no authentication required)
  app.use('/api/health', healthRoutes);

  // API routes (with authentication)
  app.use('/api/vouchers', authenticate, voucherRoutes);

  // Root endpoint
  app.get('/', (_req, res) => {
    res.json({
      service: 'KoboFlow Relayer',
      version: '1.0.0',
      status: 'running',
      endpoints: {
        health: '/api/health',
        healthDetailed: '/api/health/detailed',
        redeemVoucher: '/api/vouchers/redeem',
        redeemBatch: '/api/vouchers/redeem/batch',
        voucherStatus: '/api/vouchers/status/:buyer/:nonce',
      },
      documentation: 'https://docs.koboflow.com',
    });
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: 'Endpoint not found',
      path: req.path,
    });
  });

  // Error handler (must be last)
  app.use(errorHandler);

  return app;
}

