// src/api/auth.js
import { apiRequest } from './client';

export const signup = (payload) =>
  apiRequest('/api/auth/signup', { method: 'POST', body: payload });

export const verifySignup = (payload) =>
  apiRequest('/api/auth/verify', { method: 'POST', body: payload });

export const login = (payload) =>
  apiRequest('/api/auth/login', { method: 'POST', body: payload });

export const resendOtp = (payload) =>
  apiRequest('/api/auth/resend-otp', { method: 'POST', body: payload });

export const forgotPassword = (payload) =>
  apiRequest('/api/auth/forgot-password', { method: 'POST', body: payload });

export const verifyResetCode = (payload) =>
  apiRequest('/api/auth/verify-reset-code', { method: 'POST', body: payload });

export const resetPassword = (payload) =>
  apiRequest('/api/auth/reset-password', { method: 'POST', body: payload });

export const refreshSession = () =>
  apiRequest('/api/auth/refresh', { method: 'POST', body: {} });

export const logout = () =>
  apiRequest('/api/auth/logout', { method: 'POST', body: {}, auth: 'customer' });

export const getMe = () =>
  apiRequest('/api/auth/me', { auth: 'customer' });

export const adminLogin = (payload) =>
  apiRequest('/api/admin/auth/login', { method: 'POST', body: payload });

export const adminVerify = (payload) =>
  apiRequest('/api/admin/auth/verify', { method: 'POST', body: payload });

export const adminResendOtp = (payload) =>
  apiRequest('/api/admin/auth/resend-otp', { method: 'POST', body: payload });

export const adminLogout = () =>
  apiRequest('/api/admin/auth/logout', { method: 'POST', body: {}, auth: 'admin' });

export const adminMe = () =>
  apiRequest('/api/admin/auth/me', { auth: 'admin' });
