// src/services/email.service.js
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { OTP_PURPOSES } from '../constants/otp.js';
import { getMailer, isMailerConfigured } from '../config/mailer.js';
import { ApiError } from '../utils/ApiError.js';

const PURPOSE_COPY = {
  [OTP_PURPOSES.SIGNUP]: {
    subject: 'Verify your Wasir Express account',
    action: 'finish creating your account',
  },
  [OTP_PURPOSES.LOGIN]: {
    subject: 'Your Wasir Express login code',
    action: 'finish signing in',
  },
  [OTP_PURPOSES.FORGOT_PASSWORD]: {
    subject: 'Reset your Wasir Express password',
    action: 'reset your password',
  },
  [OTP_PURPOSES.ADMIN_LOGIN]: {
    subject: 'Wasir Express Admin Portal verification code',
    action: 'sign in to the Admin Portal',
  },
};

export const sendOtpEmail = async ({ to, code, purpose }) => {
  const copy = PURPOSE_COPY[purpose] ?? {
    subject: 'Your Wasir Express verification code',
    action: 'verify your request',
  };

  const text = `Your Wasir Express verification code is ${code}. Enter this code to ${copy.action}. It expires in 10 minutes.`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a;">
      <h2 style="margin:0 0 12px;">Wasir Express</h2>
      <p style="margin:0 0 16px;">Use the verification code below to ${copy.action}:</p>
      <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 18px;background:#f1f5f9;border-radius:10px;display:inline-block;">
        ${code}
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:#475569;">This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>
    </div>
  `;

  if (!isMailerConfigured() || env.NODE_ENV === 'test') {
    if (env.isProduction) {
      throw ApiError.unavailable('Email delivery is not configured.');
    }
    console.info(`[DEV EMAIL -> ${to}] ${copy.subject} | Code: ${code}`);
    return { sent: false, devCode: env.isDevelopment ? code : undefined };
  }

  const transporter = getMailer();
  try {
    await transporter.sendMail({
      from: env.MAIL_FROM,
      to,
      subject: copy.subject,
      text,
      html,
    });
  } catch (err) {
    logger.error({ err, to, purpose }, 'Failed to send OTP email');
    throw ApiError.unavailable('Unable to send verification email right now. Please try again.');
  }

  return { sent: true };
};
