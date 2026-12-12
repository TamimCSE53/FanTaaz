// src/seed/seedAdmin.js
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/User.js';

const seedAdmin = async () => {
  if (!env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_PASSWORD must be set in .env (min 8 characters) to seed the admin.');
  }

  await connectDB();

  const passwordHash = await bcrypt.hash(env.ADMIN_PASSWORD, 12);
  const admin = await User.findOneAndUpdate(
    { email: env.ADMIN_EMAIL },
    {
      name: 'Store Admin',
      email: env.ADMIN_EMAIL,
      passwordHash,
      role: ROLES.ADMIN,
      isVerified: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  logger.info({ email: admin.email, id: admin._id.toString() }, 'Fixed admin user seeded');
  await disconnectDB();
};

seedAdmin().catch(async (err) => {
  logger.error({ err }, 'Admin seed failed');
  await disconnectDB();
  process.exit(1);
});
