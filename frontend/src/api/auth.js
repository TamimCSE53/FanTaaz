// src/api/auth.js
import { apiRequest, resolveAssetUrl, stripApiBase } from './client';

const normalizeUser = (user) =>
  user ? { ...user, avatar: resolveAssetUrl(user.avatar) } : user;

const normalizeSession = (data) =>
  data ? { ...data, user: normalizeUser(data.user) } : data;

export const signup = (payload) =>
  apiRequest('/api/auth/signup', { method: 'POST', body: payload });

export const verifySignup = async (payload) =>
  normalizeSession(
    await apiRequest('/api/auth/verify', { method: 'POST', body: payload })
  );

export const login = async (payload) =>
  normalizeSession(
    await apiRequest('/api/auth/login', { method: 'POST', body: payload })
  );

export const resendOtp = (payload) =>
  apiRequest('/api/auth/resend-otp', { method: 'POST', body: payload });

export const forgotPassword = (payload) =>
  apiRequest('/api/auth/forgot-password', { method: 'POST', body: payload });

export const verifyResetCode = (payload) =>
  apiRequest('/api/auth/verify-reset-code', { method: 'POST', body: payload });

export const resetPassword = (payload) =>
  apiRequest('/api/auth/reset-password', { method: 'POST', body: payload });

export const refreshSession = async () =>
  normalizeSession(
    await apiRequest('/api/auth/refresh', { method: 'POST', body: {} })
  );

export const logout = () =>
  apiRequest('/api/auth/logout', { method: 'POST', body: {}, auth: 'customer' });

export const getMe = async () =>
  normalizeSession(await apiRequest('/api/auth/me', { auth: 'customer' }));

export const adminLogin = (payload) =>
  apiRequest('/api/admin/auth/login', { method: 'POST', body: payload });

export const adminVerify = async (payload) =>
  normalizeSession(
    await apiRequest('/api/admin/auth/verify', { method: 'POST', body: payload })
  );

export const adminResendOtp = (payload) =>
  apiRequest('/api/admin/auth/resend-otp', { method: 'POST', body: payload });

export const adminLogout = () =>
  apiRequest('/api/admin/auth/logout', { method: 'POST', body: {}, auth: 'admin' });

export const adminMe = async () =>
  normalizeSession(await apiRequest('/api/admin/auth/me', { auth: 'admin' }));

export const updateProfile = async (payload, { isAdmin = false } = {}) => {
  const path = isAdmin ? '/api/admin/auth/profile' : '/api/auth/profile';
  const auth = isAdmin ? 'admin' : 'customer';
  const body = {
    ...payload,
    ...(payload.avatar !== undefined && { avatar: stripApiBase(payload.avatar) }),
  };
  const data = await apiRequest(path, { method: 'PATCH', body, auth });
  return normalizeUser(data.user);
};

export const uploadAvatar = async (file, { isAdmin = false } = {}) => {
  const path = isAdmin ? '/api/admin/auth/avatar' : '/api/auth/avatar';
  const auth = isAdmin ? 'admin' : 'customer';
  const data = await apiRequest(path, {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
    rawBody: true,
    auth,
  });
  return normalizeUser(data.user);
};

export const changePassword = async (payload, { isAdmin = false } = {}) => {
  const path = isAdmin ? '/api/admin/auth/password' : '/api/auth/password';
  const auth = isAdmin ? 'admin' : 'customer';
  return apiRequest(path, { method: 'PATCH', body: payload, auth });
};
