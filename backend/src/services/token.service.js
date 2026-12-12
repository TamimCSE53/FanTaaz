// src/services/token.service.js
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { ApiError } from '../utils/ApiError.js';

const hashToken = (rawToken) =>
  crypto.createHash('sha256').update(String(rawToken)).digest('hex');

const verifyJwt = (token, secret, errorMessage) => {
  try {
    return jwt.verify(token, secret);
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Session expired. Please sign in again.');
    }
    throw ApiError.unauthorized(errorMessage);
  }
};

export const signAccessToken = (user) =>
  jwt.sign(
    { sub: user.id ?? user._id.toString(), role: user.role, email: user.email },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES }
  );

export const verifyAccessToken = (token) =>
  verifyJwt(token, env.JWT_ACCESS_SECRET, 'Invalid access token.');

export const signAdminToken = (user) =>
  jwt.sign(
    {
      sub: user.id ?? user._id.toString(),
      role: user.role,
      email: user.email,
      scope: 'admin',
      tv: user.adminTokenVersion ?? 0,
    },
    env.JWT_ADMIN_SECRET,
    { expiresIn: env.JWT_ADMIN_EXPIRES }
  );

export const verifyAdminToken = (token) => {
  const payload = verifyJwt(token, env.JWT_ADMIN_SECRET, 'Invalid admin token.');
  if (payload.scope !== 'admin') {
    throw ApiError.forbidden('Invalid admin token scope.');
  }
  return payload;
};

export const signResetToken = (user) =>
  jwt.sign(
    { sub: user.id ?? user._id.toString(), email: user.email, purpose: 'password-reset' },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '10m' }
  );

export const verifyResetToken = (token) => {
  const payload = verifyJwt(token, env.JWT_ACCESS_SECRET, 'Invalid or expired password reset token.');
  if (payload.purpose !== 'password-reset') {
    throw ApiError.unauthorized('Invalid password reset token.');
  }
  return payload;
};

export const createRefreshToken = async ({ userId, userAgent = '', ip = '' }) => {
  const rawToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    user: userId,
    tokenHash,
    expiresAt,
    userAgent: String(userAgent).slice(0, 250),
    ip: String(ip).slice(0, 64),
  });

  return { rawToken, expiresAt };
};

export const rotateRefreshToken = async ({ rawToken, userAgent = '', ip = '' }) => {
  if (!rawToken) throw ApiError.unauthorized('Refresh token is required.');

  const tokenHash = hashToken(rawToken);
  const existing = await RefreshToken.findOne({ tokenHash });

  if (!existing || existing.expiresAt.getTime() <= Date.now()) {
    throw ApiError.unauthorized('Refresh session expired. Please sign in again.');
  }

  if (existing.revokedAt) {
    // Token reuse detected: revoke all active sessions for this user.
    await RefreshToken.updateMany(
      { user: existing.user, revokedAt: null },
      { revokedAt: new Date() }
    );
    throw ApiError.unauthorized('Refresh token has been revoked. Please sign in again.');
  }

  const next = await createRefreshToken({ userId: existing.user, userAgent, ip });
  existing.revokedAt = new Date();
  existing.replacedByHash = hashToken(next.rawToken);
  await existing.save();

  return { userId: existing.user, refreshToken: next.rawToken, expiresAt: next.expiresAt };
};

export const revokeRefreshToken = async (rawToken) => {
  if (!rawToken) return;
  await RefreshToken.updateOne(
    { tokenHash: hashToken(rawToken), revokedAt: null },
    { revokedAt: new Date() }
  );
};

export const revokeAllUserTokens = async (userId) => {
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
};

export const clearCookieOptions = () => ({
  httpOnly: true,
  sameSite: env.isProduction ? 'none' : 'lax',
  secure: env.isProduction,
  path: '/',
});

export const authCookieOptions = (maxAgeMs) => ({
  ...clearCookieOptions(),
  maxAge: maxAgeMs,
});
