// src/constants/otp.js
export const OTP = Object.freeze({
  LENGTH: 6,
  TTL_MS: 10 * 60 * 1000,
  RESEND_COOLDOWN_MS: 30 * 1000,
  MAX_SENDS_PER_HOUR: 5,
  MAX_ATTEMPTS: 5,
});

export const OTP_PURPOSES = Object.freeze({
  SIGNUP: 'signup',
  LOGIN: 'login',
  FORGOT_PASSWORD: 'forgot-password',
  ADMIN_LOGIN: 'admin-login',
});