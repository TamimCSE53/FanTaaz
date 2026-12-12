// src/middleware/requireAuth.js
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { verifyAccessToken, verifyAdminToken } from '../services/token.service.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const extractBearerToken = (req) => {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
};

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req) || req.cookies?.accessToken;
  if (!token) throw ApiError.unauthorized();

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists.');

  req.user = user;
  next();
});

export const requireAdmin = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req) || req.cookies?.adminToken;
  if (!token) throw ApiError.unauthorized('Admin authentication required.');

  const payload = verifyAdminToken(token);
  if (payload.role !== ROLES.ADMIN) {
    throw ApiError.forbidden('Admin access required.');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.role !== ROLES.ADMIN || user.email !== env.ADMIN_EMAIL) {
    throw ApiError.forbidden('You do not have admin permission.');
  }
  if ((payload.tv ?? 0) !== (user.adminTokenVersion ?? 0)) {
    throw ApiError.unauthorized('Admin session has been logged out.');
  }

  req.user = user;
  next();
});
