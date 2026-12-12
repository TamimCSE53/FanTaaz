// src/services/storage.service.js
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { UploadedImage } from '../models/UploadedImage.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(here, '../../uploads');

const EXT_TO_CONTENT_TYPE = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const isSafeFilename = (filename) =>
  Boolean(filename) && filename !== '.' && filename !== '..' && !filename.includes('/') && !filename.includes('\\');

const isDbConnected = () => mongoose.connection.readyState === 1;

export const saveUploadedImage = async ({ buffer, ext }) => {
  const filename = `${crypto.randomUUID()}.${ext}`;
  const contentType = EXT_TO_CONTENT_TYPE[ext] || 'image/png';

  if (isDbConnected()) {
    // Store in MongoDB so uploads survive ephemeral container restarts on hosts like Render.
    await UploadedImage.create({ filename, contentType, data: buffer });
  } else {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOADS_DIR, filename), buffer);
  }

  return `/uploads/${filename}`;
};

export const getUploadedImage = async (filename) => {
  const safeName = path.basename(String(filename || ''));
  if (!isSafeFilename(safeName) || !isDbConnected()) return null;

  const doc = await UploadedImage.findOne({ filename: safeName }).lean();
  if (!doc || !doc.data) return null;

  const data = Buffer.isBuffer(doc.data)
    ? doc.data
    : doc.data.buffer
      ? Buffer.from(doc.data.buffer)
      : Buffer.from(doc.data);

  return {
    filename: doc.filename,
    contentType: doc.contentType,
    data,
  };
};

export const deleteUploadedImage = async (urlPath) => {
  if (typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) return;
  const filename = path.basename(urlPath);
  if (!isSafeFilename(filename)) return;

  if (isDbConnected()) {
    await UploadedImage.deleteOne({ filename }).catch(() => {});
  }
  await fs.unlink(path.join(UPLOADS_DIR, filename)).catch(() => {});
};
