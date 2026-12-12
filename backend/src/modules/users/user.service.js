// src/modules/users/user.service.js
import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { Cart } from '../../models/Cart.js';
import { RefreshToken } from '../../models/RefreshToken.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';

export const listUsers = async () => {
  const users = await User.find().sort({ createdAt: -1 });
  return users.map((u) => u.toJSON());
};

export const deleteUser = async (targetUserId, actingAdminId) => {
  if (!mongoose.isValidObjectId(targetUserId)) {
    throw ApiError.notFound('User not found.');
  }

  const target = await User.findById(targetUserId);
  if (!target) throw ApiError.notFound('User not found.');

  if (target._id.toString() === actingAdminId.toString() || target.email === env.ADMIN_EMAIL) {
    throw ApiError.forbidden('You cannot remove your own admin account.');
  }

  await Promise.all([
    Cart.deleteOne({ user: target._id }),
    RefreshToken.deleteMany({ user: target._id }),
    User.deleteOne({ _id: target._id }),
  ]);

  return { deletedId: target._id.toString() };
};
