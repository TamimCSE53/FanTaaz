// src/app.js
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import apiRouter from './routes/index.js';
import paymentWebhookRouter from './modules/payments/payment.webhook.js';
import { uploadBodyParser } from './middleware/upload.js';
import { apiRateLimit } from './middleware/rateLimit.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { UPLOADS_DIR } from './services/storage.service.js';
import { ApiError } from './utils/ApiError.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.disable('x-powered-by');
// In production, the app runs behind one proxy. Trusting it makes rate limits see real client IPs.
app.set('trust proxy', env.isProduction ? 1 : false);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.CLIENT_ORIGINS.includes(origin)) {
        return callback(null, true);
      }
      return callback(ApiError.forbidden('Origin not allowed by CORS.'));
    },
    credentials: true,
  })
);
app.use(pinoHttp({ logger }));
app.use(cookieParser());
app.use('/uploads', express.static(UPLOADS_DIR));

// Payment webhooks need the raw body for signature checks. Mount before express.json().
app.use('/api/payments/webhook', paymentWebhookRouter);

// Image uploads allow up to 2 MB binary or 4 MB base64 JSON payloads.
app.use('/api/admin/uploads', uploadBodyParser);
app.use('/api/auth/avatar', uploadBodyParser);
app.use('/api/admin/auth/avatar', uploadBodyParser);

app.use(express.json({ limit: '100kb' }));
app.use(sanitizeInput);

app.get('/', (req, res) => {
  res.json({
    success: true,
    data: { name: 'Wasir Express API', health: '/health', api: '/api' },
  });
});

app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use('/api', apiRateLimit, apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
