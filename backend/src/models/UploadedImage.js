// src/models/UploadedImage.js
import mongoose from 'mongoose';

const uploadedImageSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    contentType: {
      type: String,
      required: true,
      enum: ['image/png', 'image/jpeg', 'image/webp'],
    },
    data: {
      type: Buffer,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const UploadedImage = mongoose.model('UploadedImage', uploadedImageSchema);
