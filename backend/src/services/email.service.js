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

const parseSender = (mailFrom) => {
  const match = String(mailFrom || '').match(/^"?([^"<]+)"?\s*<([^>]+)>$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { name: 'Wasir Express', email: String(mailFrom || '').trim() };
};

const sendViaBrevo = async ({ to, subject, text, html }) => {
  const sender = parseSender(env.MAIL_FROM);
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo API error (${res.status}): ${body}`);
  }
};

const sendViaResend = async ({ to, subject, text, html }) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${body}`);
  }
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

  try {
    if (env.BREVO_API_KEY) {
      await sendViaBrevo({ to, subject: copy.subject, text, html });
    } else if (env.RESEND_API_KEY) {
      await sendViaResend({ to, subject: copy.subject, text, html });
    } else {
      const transporter = getMailer();
      await transporter.sendMail({
        from: env.MAIL_FROM,
        to,
        subject: copy.subject,
        text,
        html,
      });
    }
  } catch (err) {
    logger.error({ err, to, purpose }, 'Failed to send OTP email');
    throw ApiError.unavailable('Unable to send verification email right now. Please try again.');
  }

  return { sent: true };
};
