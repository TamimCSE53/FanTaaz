// src/middleware/rateLimit.js
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    handler: (req, res) => {
      res.status(429).json({ success: false, message });
    },
  });

export const apiRateLimit = createLimiter(
  15 * 60 * 1000,
  300,
  'Too many requests. Please slow down and try again.'
);

export const authRateLimit = createLimiter(
  15 * 60 * 1000,
  20,
  'Too many authentication attempts. Please try again later.'
);

export const otpRateLimit = createLimiter(
  15 * 60 * 1000,
  12,
  'Too many verification requests. Please wait before trying again.'
);

export const adminAuthRateLimit = createLimiter(
  15 * 60 * 1000,
  10,
  'Too many admin sign-in attempts. Please try again later.'
);
