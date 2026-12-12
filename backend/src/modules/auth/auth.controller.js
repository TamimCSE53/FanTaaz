// src/modules/auth/auth.controller.js
import { env } from '../../config/env.js';
import { authCookieOptions, clearCookieOptions } from '../../services/token.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as profileService from '../users/profile.service.js';
import * as authService from './auth.service.js';

const ACCESS_COOKIE = 'accessToken';
const REFRESH_COOKIE = 'refreshToken';
const REFRESH_MAX_AGE_MS = env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

const setSessionCookies = (res, { accessToken, refreshToken }) => {
  res.cookie(ACCESS_COOKIE, accessToken, authCookieOptions(REFRESH_MAX_AGE_MS));
  res.cookie(REFRESH_COOKIE, refreshToken, authCookieOptions(REFRESH_MAX_AGE_MS));
};

const clearSessionCookies = (res) => {
  const opts = clearCookieOptions();
  res.clearCookie(ACCESS_COOKIE, opts);
  res.clearCookie(REFRESH_COOKIE, opts);
};

const sendSessionResponse = (res, session) => {
  setSessionCookies(res, session);
  res.status(200).json({
    success: true,
    data: {
      user: session.user,
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
    },
  });
};

export const signup = asyncHandler(async (req, res) => {
  const data = await authService.startSignup(req.body);
  res.status(200).json({
    success: true,
    message: 'Verification code sent to your email.',
    data,
  });
});

export const login = asyncHandler(async (req, res) => {
  const session = await authService.login({
    ...req.body,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });

  sendSessionResponse(res, session);
});

export const verify = asyncHandler(async (req, res) => {
  const session = await authService.verifyAuthCode({
    ...req.body,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });

  sendSessionResponse(res, session);
});

export const resendOtp = asyncHandler(async (req, res) => {
  const data = await authService.resendAuthCode(req.body);
  res.status(200).json({
    success: true,
    message: 'A new verification code has been sent.',
    data,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.startForgotPassword(req.body);
  res.status(200).json({
    success: true,
    message: 'Password reset verification code sent to your email.',
    data,
  });
});

export const verifyResetCode = asyncHandler(async (req, res) => {
  const data = await authService.verifyForgotPasswordCode(req.body);
  res.status(200).json({
    success: true,
    message: 'Verification code confirmed. You can now reset your password.',
    data,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(req.body);
  clearSessionCookies(res);
  res.status(200).json({
    success: true,
    message: data.message,
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE];
  const session = await authService.refreshSession({
    rawToken,
    userAgent: req.get('user-agent'),
    ip: req.ip,
  });

  sendSessionResponse(res, session);
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE];
  await authService.logoutSession(rawToken);
  clearSessionCookies(res);
  res.status(200).json({ success: true, message: 'Logged out.' });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user.toJSON() } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await profileService.updateProfile(req.user._id, req.body);
  res.status(200).json({ success: true, data: { user } });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  const data = await profileService.updateAvatar(req.user._id, req.uploadedImage);
  res.status(200).json({ success: true, data });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const data = await profileService.changePassword(req.user._id, req.body);
  res.status(200).json({ success: true, message: data.message });
});
