// src/modules/auth/auth.service.js
import bcrypt from 'bcryptjs';
import { OTP_PURPOSES } from '../../constants/otp.js';
import { ROLES } from '../../constants/roles.js';
import { PendingSignup } from '../../models/PendingSignup.js';
import { User } from '../../models/User.js';
import { clearOtp, issueOtp, verifyOtp } from '../../services/otp.service.js';
import {
  createRefreshToken,
  revokeAllUserTokens,
  revokeRefreshToken,
  rotateRefreshToken,
  signAccessToken,
  signResetToken,
  verifyResetToken,
} from '../../services/token.service.js';
import { ApiError } from '../../utils/ApiError.js';

const BCRYPT_ROUNDS = 12;
const PENDING_SIGNUP_TTL_MS = 30 * 60 * 1000;

const issueUserSession = async ({ user, userAgent, ip }) => {
  const accessToken = signAccessToken(user);
  const { rawToken: refreshToken, expiresAt } = await createRefreshToken({
    userId: user._id,
    userAgent,
    ip,
  });

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
    refreshExpiresAt: expiresAt,
  };
};

export const startSignup = async ({ name, email, password }) => {
  const exists = await User.exists({ email });
  if (exists) {
    throw ApiError.conflict('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await PendingSignup.findOneAndUpdate(
    { email },
    {
      name,
      email,
      passwordHash,
      expiresAt: new Date(Date.now() + PENDING_SIGNUP_TTL_MS),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return issueOtp({ email, purpose: OTP_PURPOSES.SIGNUP });
};

export const login = async ({ email, password, userAgent, ip }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw ApiError.unauthorized('Incorrect email or password.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw ApiError.unauthorized('Incorrect email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  return issueUserSession({ user, userAgent, ip });
};

export const verifyAuthCode = async ({ email, code, userAgent, ip }) => {
  await verifyOtp({ email, purpose: OTP_PURPOSES.SIGNUP, code });

  const pending = await PendingSignup.findOne({ email });
  if (!pending) {
    throw ApiError.badRequest('Your signup session expired. Please sign up again.');
  }

  const exists = await User.exists({ email });
  if (exists) {
    await PendingSignup.deleteOne({ _id: pending._id });
    throw ApiError.conflict('An account with this email already exists.');
  }

  const user = await User.create({
    name: pending.name,
    email: pending.email,
    passwordHash: pending.passwordHash,
    role: ROLES.CUSTOMER,
    isVerified: true,
    lastLoginAt: new Date(),
  });
  await PendingSignup.deleteOne({ _id: pending._id });

  return issueUserSession({ user, userAgent, ip });
};

export const resendAuthCode = async ({ email, purpose }) => {
  if (purpose === OTP_PURPOSES.SIGNUP) {
    const pending = await PendingSignup.findOne({ email });
    if (!pending) {
      throw ApiError.badRequest('Your signup session has ended. Please sign up again.');
    }
    return issueOtp({ email, purpose, enforceCooldown: true });
  }

  const userExists = await User.exists({ email });
  if (!userExists) {
    throw ApiError.notFound('No account found with this email.');
  }

  return issueOtp({ email, purpose, enforceCooldown: true });
};

export const startForgotPassword = async ({ email }) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw ApiError.notFound('No account found with this email.');
  }

  return issueOtp({ email, purpose: OTP_PURPOSES.FORGOT_PASSWORD });
};

export const verifyForgotPasswordCode = async ({ email, code }) => {
  await verifyOtp({ email, purpose: OTP_PURPOSES.FORGOT_PASSWORD, code });

  const user = await User.findOne({ email });
  if (!user) {
    throw ApiError.notFound('Account not found.');
  }

  const resetToken = signResetToken(user);
  return { resetToken, expiresInSeconds: 600 };
};

export const resetPassword = async ({ resetToken, email, code, password, newPassword }) => {
  const nextPassword = password || newPassword;
  let user;

  if (resetToken) {
    const payload = verifyResetToken(resetToken);
    user = await User.findById(payload.sub);
  } else {
    await verifyOtp({ email, purpose: OTP_PURPOSES.FORGOT_PASSWORD, code });
    user = await User.findOne({ email });
  }

  if (!user) {
    throw ApiError.notFound('Account not found.');
  }

  user.passwordHash = await bcrypt.hash(nextPassword, BCRYPT_ROUNDS);
  await user.save();

  await clearOtp({ email: user.email, purpose: OTP_PURPOSES.FORGOT_PASSWORD });
  await revokeAllUserTokens(user._id);

  return { message: 'Password updated successfully. Please sign in.' };
};

export const refreshSession = async ({ rawToken, userAgent, ip }) => {
  const rotated = await rotateRefreshToken({ rawToken, userAgent, ip });
  const user = await User.findById(rotated.userId);
  if (!user) {
    throw ApiError.unauthorized('Account no longer exists.');
  }

  return {
    user: user.toJSON(),
    accessToken: signAccessToken(user),
    refreshToken: rotated.refreshToken,
    refreshExpiresAt: rotated.expiresAt,
  };
};

export const logoutSession = async (rawToken) => {
  await revokeRefreshToken(rawToken);
};
