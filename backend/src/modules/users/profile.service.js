// src/modules/users/profile.service.js
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { RefreshToken } from '../../models/RefreshToken.js';
import { User } from '../../models/User.js';
import { deleteUploadedImage, saveUploadedImage } from '../../services/storage.service.js';
import { ApiError } from '../../utils/ApiError.js';

const BCRYPT_ROUNDS = 12;

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100).optional(),
  avatar: z
    .string()
    .trim()
    .max(1000)
    .refine(
      (v) => v === '' || v.startsWith('/uploads/') || /^https?:\/\//i.test(v),
      'Avatar must be an http(s) URL or /uploads/ path.'
    )
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password must be at most 128 characters.'),
});

export const updateProfile = async (userId, payload) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('Account not found.');

  const previousAvatar = user.avatar;
  if (payload.name !== undefined) user.name = payload.name;
  if (payload.avatar !== undefined) user.avatar = payload.avatar;

  await user.save();

  if (payload.avatar !== undefined && previousAvatar && previousAvatar !== payload.avatar) {
    await deleteUploadedImage(previousAvatar);
  }

  return user.toJSON();
};

export const updateAvatar = async (userId, uploadedImage) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('Account not found.');

  const previousAvatar = user.avatar;
  const url = await saveUploadedImage(uploadedImage);

  user.avatar = url;
  await user.save();

  if (previousAvatar && previousAvatar !== url) {
    await deleteUploadedImage(previousAvatar);
  }

  return { user: user.toJSON(), url };
};

export const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.notFound('Account not found.');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw ApiError.badRequest('Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  return { message: 'Password updated successfully.' };
};
