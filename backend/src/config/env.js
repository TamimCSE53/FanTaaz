// src/config/env.js
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

// Load backend/.env regardless of the folder the command runs from.
const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../.env'), quiet: true });

const secret = (name) => z.string().min(32, `${name} must be at least 32 characters`);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3005),
  CLIENT_URL: z.string().trim().min(1).default('http://localhost:5173'),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

  JWT_ACCESS_SECRET: secret('JWT_ACCESS_SECRET'),
  JWT_ADMIN_SECRET: secret('JWT_ADMIN_SECRET'),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_ADMIN_EXPIRES: z.string().default('8h'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(30).default(7),

  SMTP_HOST: z.string().trim().optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: z.string().trim().optional(),
  SMTP_PASS: z.string().optional(),
  BREVO_API_KEY: z.string().trim().optional(),
  RESEND_API_KEY: z.string().trim().optional(),
  MAIL_FROM: z.string().trim().default('Wasir Express <no-reply@wasirexpress.com>'),

  ADMIN_EMAIL: z.email({ message: 'ADMIN_EMAIL must be a valid email' }).default('admin@wasirexpress.com'),
  ADMIN_PASSWORD: z.string().min(8, 'ADMIN_PASSWORD must be at least 8 characters').optional(),

  PAYMENT_WEBHOOK_SECRET: z.string().trim().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const lines = parsed.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
}

const data = parsed.data;

const clientOrigins = data.CLIENT_URL.split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

for (const origin of clientOrigins) {
  if (!z.url().safeParse(origin).success) {
    throw new Error(`Invalid CLIENT_URL origin: ${origin}`);
  }
}

if (data.JWT_ACCESS_SECRET === data.JWT_ADMIN_SECRET) {
  throw new Error('JWT_ACCESS_SECRET and JWT_ADMIN_SECRET must be different');
}

const isProduction = data.NODE_ENV === 'production';

const hasSmtp = Boolean(data.SMTP_HOST && data.SMTP_USER && data.SMTP_PASS);
const hasHttpEmail = Boolean(data.BREVO_API_KEY || data.RESEND_API_KEY);

if (isProduction && !hasSmtp && !hasHttpEmail) {
  throw new Error(
    'Email delivery config required in production (BREVO_API_KEY, RESEND_API_KEY, or SMTP_*)'
  );
}

export const env = Object.freeze({
  ...data,
  CLIENT_ORIGINS: Object.freeze(clientOrigins),
  ADMIN_EMAIL: data.ADMIN_EMAIL.trim().toLowerCase(),
  isProduction,
  isDevelopment: data.NODE_ENV === 'development',
});
