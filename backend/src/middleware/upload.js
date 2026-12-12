// src/middleware/upload.js
import express from 'express';
import { ApiError } from '../utils/ApiError.js';

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

const ALLOWED_MIME = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/webp', 'webp'],
]);

const detectImageExt = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
};

export const uploadBodyParser = (req, res, next) => {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (contentType.startsWith('image/')) {
    return express.raw({ type: 'image/*', limit: MAX_UPLOAD_BYTES })(req, res, next);
  }
  return express.json({ limit: '4mb' })(req, res, next);
};

export const parseImageUpload = (req, res, next) => {
  let buffer;
  let declaredExt = null;

  if (Buffer.isBuffer(req.body)) {
    const mime = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    declaredExt = ALLOWED_MIME.get(mime);
    if (!declaredExt) {
      return next(ApiError.badRequest('Only PNG, JPG, and WebP images are supported.'));
    }
    buffer = req.body;
  } else if (req.body && typeof req.body.dataUrl === 'string') {
    const match = req.body.dataUrl.match(/^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      return next(ApiError.badRequest('Provide a valid base64 PNG, JPG, or WebP image dataUrl.'));
    }
    declaredExt = ALLOWED_MIME.get(match[1].toLowerCase());
    buffer = Buffer.from(match[2], 'base64');
  } else {
    return next(ApiError.badRequest('Image payload is required.'));
  }

  if (!buffer.length || buffer.length > MAX_UPLOAD_BYTES) {
    return next(ApiError.badRequest('Image must be between 1 byte and 2 MB.'));
  }

  const detectedExt = detectImageExt(buffer);
  if (!detectedExt || (declaredExt && detectedExt !== declaredExt)) {
    return next(ApiError.badRequest('Uploaded file content is not a valid PNG, JPG, or WebP image.'));
  }

  req.uploadedImage = { buffer, ext: detectedExt };
  return next();
};
