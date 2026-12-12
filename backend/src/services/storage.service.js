// src/services/storage.service.js
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(here, '../../uploads');

export const saveUploadedImage = async ({ buffer, ext }) => {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, buffer);
  return `/uploads/${filename}`;
};

export const deleteUploadedImage = async (urlPath) => {
  if (typeof urlPath !== 'string' || !urlPath.startsWith('/uploads/')) return;
  const filename = path.basename(urlPath);
  if (!filename || filename === '.' || filename === '..') return;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.unlink(fullPath).catch(() => {});
};
