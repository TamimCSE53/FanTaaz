// src/services/otp.service.js
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { OTP } from '../constants/otp.js';
import { Otp } from '../models/Otp.js';
import { ApiError } from '../utils/ApiError.js';
import { sendOtpEmail } from './email.service.js';

const HOUR_MS = 60 * 60 * 1000;

const hashCode = (email, purpose, code) =>
  crypto
    .createHmac('sha256', env.JWT_ACCESS_SECRET)
    .update(`${email}:${purpose}:${code}`)
    .digest('hex');

const generateNumericCode = () =>
  String(crypto.randomInt(10 ** (OTP.LENGTH - 1), 10 ** OTP.LENGTH));

export const issueOtp = async ({ email, purpose, enforceCooldown = false }) => {
  const cleanEmail = String(email).trim().toLowerCase();
  const now = new Date();
  const existing = await Otp.findOne({ email: cleanEmail, purpose });

  let sendCount = 1;
  let sendWindowStart = now;

  if (existing) {
    if (enforceCooldown) {
      const elapsed = now.getTime() - existing.lastSentAt.getTime();
      if (elapsed < OTP.RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((OTP.RESEND_COOLDOWN_MS - elapsed) / 1000);
        throw ApiError.tooManyRequests(
          `Please wait ${waitSeconds} seconds before requesting a new code.`
        );
      }
    }

    const withinWindow = now.getTime() - existing.sendWindowStart.getTime() < HOUR_MS;
    if (withinWindow) {
      if (existing.sendCount >= OTP.MAX_SENDS_PER_HOUR) {
        throw ApiError.tooManyRequests(
          'Too many verification codes sent. Please try again in an hour.'
        );
      }
      sendCount = existing.sendCount + 1;
      sendWindowStart = existing.sendWindowStart;
    }
  }

  const code = generateNumericCode();
  const expiresAt = new Date(now.getTime() + OTP.TTL_MS);

  await Otp.findOneAndUpdate(
    { email: cleanEmail, purpose },
    {
      email: cleanEmail,
      purpose,
      codeHash: hashCode(cleanEmail, purpose, code),
      attempts: 0,
      sendCount,
      sendWindowStart,
      lastSentAt: now,
      expiresAt,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const delivery = await sendOtpEmail({ to: cleanEmail, code, purpose });

  return {
    email: cleanEmail,
    purpose,
    expiresAt: expiresAt.getTime(),
    lastSentAt: now.getTime(),
    ...(delivery.devCode && { devCode: delivery.devCode }),
  };
};

export const verifyOtp = async ({ email, purpose, code }) => {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanCode = String(code ?? '').trim();
  const record = await Otp.findOne({ email: cleanEmail, purpose });

  if (!record) {
    throw ApiError.badRequest('Your verification session has ended. Please request a new code.');
  }
  if (Date.now() > record.expiresAt.getTime()) {
    throw ApiError.badRequest('This code has expired. Request a new one.');
  }
  if (record.attempts >= OTP.MAX_ATTEMPTS) {
    throw ApiError.tooManyRequests('Too many wrong attempts. Request a new code.');
  }

  const candidateHash = Buffer.from(hashCode(cleanEmail, purpose, cleanCode), 'hex');
  const storedHash = Buffer.from(record.codeHash, 'hex');
  const matches =
    candidateHash.length === storedHash.length &&
    crypto.timingSafeEqual(candidateHash, storedHash);

  if (!matches) {
    const attempts = record.attempts + 1;
    record.attempts = attempts;
    await record.save();

    const left = OTP.MAX_ATTEMPTS - attempts;
    if (left > 0) {
      throw ApiError.badRequest(`Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.`);
    }
    throw ApiError.tooManyRequests('Too many wrong attempts. Request a new code.');
  }

  await Otp.deleteOne({ _id: record._id });
  return true;
};

export const clearOtp = async ({ email, purpose }) => {
  const cleanEmail = String(email).trim().toLowerCase();
  await Otp.deleteOne({ email: cleanEmail, purpose });
};
