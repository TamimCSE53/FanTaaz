// src/config/logger.js
import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.isProduction ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'password',
      '*.password',
      'passwordHash',
      '*.passwordHash',
      'code',
      '*.code',
      'accessToken',
      'refreshToken',
    ],
    censor: '[redacted]',
  },
});