// src/config/mailer.js
import nodemailer from 'nodemailer';
import { env } from './env.js';
import { logger } from './logger.js';

const PLACEHOLDER_VALUES = new Set(['you@example.com', 'your_app_password', 'change_me']);

let transporter = null;

export const isMailerConfigured = () => {
  const host = env.SMTP_HOST?.trim();
  const user = env.SMTP_USER?.trim();
  const pass = env.SMTP_PASS?.trim();
  if (!host || !user || !pass) return false;
  if (PLACEHOLDER_VALUES.has(user) || PLACEHOLDER_VALUES.has(pass)) return false;
  return true;
};

export const getMailer = () => {
  if (!isMailerConfigured()) return null;

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      pool: true,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporter;
};

export const verifyMailer = async () => {
  const mailer = getMailer();
  if (!mailer) {
    logger.warn('SMTP not configured — OTP codes will log to console in development');
    return false;
  }

  try {
    await mailer.verify();
    logger.info({ host: env.SMTP_HOST, port: env.SMTP_PORT }, 'SMTP mailer verified');
    return true;
  } catch (err) {
    logger.error({ err }, 'SMTP verification failed');
    return false;
  }
};
