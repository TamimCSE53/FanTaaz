// src/seed/emptyDb.js
import fs from 'node:fs/promises';
import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../config/logger.js';
import { Announcement } from '../models/Announcement.js';
import { Cart } from '../models/Cart.js';
import { Category } from '../models/Category.js';
import { HeroSlide } from '../models/HeroSlide.js';
import { Order } from '../models/Order.js';
import { Otp } from '../models/Otp.js';
import { PendingSignup } from '../models/PendingSignup.js';
import { Product } from '../models/Product.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { UploadedImage } from '../models/UploadedImage.js';
import { User } from '../models/User.js';
import { UPLOADS_DIR } from '../services/storage.service.js';

const MODELS = [
  User,
  PendingSignup,
  Otp,
  RefreshToken,
  Category,
  Product,
  HeroSlide,
  Announcement,
  Cart,
  Order,
  UploadedImage,
];

const emptyDatabase = async () => {
  await connectDB();

  for (const Model of MODELS) {
    const result = await Model.deleteMany({});
    logger.info({ collection: Model.collection.collectionName, deleted: result.deletedCount }, 'Cleared collection');
  }

  // Clear any uploaded test files
  const entries = await fs.readdir(UPLOADS_DIR).catch(() => []);
  await Promise.all(entries.map((name) => fs.rm(`${UPLOADS_DIR}/${name}`, { force: true })));

  logger.info('Database and uploads emptied cleanly');
  await disconnectDB();
};

emptyDatabase().catch(async (err) => {
  logger.error({ err }, 'Database reset failed');
  await disconnectDB();
  process.exit(1);
});
