// src/modules/adminAuth/adminAuth.service.js
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { OTP_PURPOSES } from '../../constants/otp.js';
import { ROLES } from '../../constants/roles.js';
import { User } from '../../models/User.js';
import { issueOtp, verifyOtp } from '../../services/otp.service.js';
import { signAdminToken } from '../../services/token.service.js';
import { ApiError } from '../../utils/ApiError.js';

const assertFixedAdminEmail = (email) => {
  if (email !== env.ADMIN_EMAIL) {
    throw ApiError.forbidden('Only the authorized admin email can sign in.');
  }
};

export const startAdminLogin = async ({ email, password }) => {
  assertFixedAdminEmail(email);

  const admin = await User.findOne({ email: env.ADMIN_EMAIL, role: ROLES.ADMIN }).select(
    '+passwordHash'
  );
  if (!admin) {
    throw ApiError.unauthorized('Admin account is not set up. Run seed:admin first.');
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    throw ApiError.unauthorized('Incorrect admin email or password.');
  }

  return issueOtp({ email: env.ADMIN_EMAIL, purpose: OTP_PURPOSES.ADMIN_LOGIN });
};

export const verifyAdminLogin = async ({ email, code }) => {
  assertFixedAdminEmail(email);

  await verifyOtp({
    email: env.ADMIN_EMAIL,
    purpose: OTP_PURPOSES.ADMIN_LOGIN,
    code,
  });

  const admin = await User.findOneAndUpdate(
    { email: env.ADMIN_EMAIL, role: ROLES.ADMIN },
    { lastLoginAt: new Date() },
    { new: true }
  );
  if (!admin) {
    throw ApiError.forbidden('Admin account not found.');
  }

  const accessToken = signAdminToken(admin);
  return { user: admin.toJSON(), accessToken };
};

export const resendAdminOtp = async ({ email }) => {
  assertFixedAdminEmail(email);

  const adminExists = await User.exists({ email: env.ADMIN_EMAIL, role: ROLES.ADMIN });
  if (!adminExists) {
    throw ApiError.unauthorized('Admin account is not set up.');
  }

  return issueOtp({
    email: env.ADMIN_EMAIL,
    purpose: OTP_PURPOSES.ADMIN_LOGIN,
    enforceCooldown: true,
  });
};
