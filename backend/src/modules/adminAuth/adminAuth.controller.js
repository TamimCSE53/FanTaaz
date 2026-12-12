// src/modules/adminAuth/adminAuth.controller.js
import { User } from '../../models/User.js';
import {
  authCookieOptions,
  clearCookieOptions,
  verifyAdminToken,
} from '../../services/token.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as profileService from '../users/profile.service.js';
import * as adminAuthService from './adminAuth.service.js';

const ADMIN_COOKIE = 'adminToken';
const ADMIN_COOKIE_MAX_AGE_MS = 8 * 60 * 60 * 1000;

export const login = asyncHandler(async (req, res) => {
  const data = await adminAuthService.startAdminLogin(req.body);
  res.status(200).json({
    success: true,
    message: 'A 6-digit verification code has been sent to the admin email.',
    data,
  });
});

export const verify = asyncHandler(async (req, res) => {
  const session = await adminAuthService.verifyAdminLogin(req.body);
  res.cookie(ADMIN_COOKIE, session.accessToken, authCookieOptions(ADMIN_COOKIE_MAX_AGE_MS));

  res.status(200).json({
    success: true,
    data: {
      user: session.user,
      accessToken: session.accessToken,
    },
  });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const data = await adminAuthService.resendAdminOtp(req.body);
  res.status(200).json({
    success: true,
    message: 'A new admin verification code has been sent.',
    data,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const header = req.headers.authorization;
  const bearer = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const token = bearer || req.cookies?.[ADMIN_COOKIE];

  if (token) {
    try {
      const payload = verifyAdminToken(token);
      await User.updateOne({ _id: payload.sub }, { $inc: { adminTokenVersion: 1 } });
    } catch {
      // Ignore invalid or already-expired token on logout
    }
  }

  res.clearCookie(ADMIN_COOKIE, clearCookieOptions());
  res.status(200).json({ success: true, message: 'Admin logged out.' });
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
