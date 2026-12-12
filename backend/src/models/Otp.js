// src/models/Otp.js
import mongoose from 'mongoose';
import { OTP_PURPOSES } from '../constants/otp.js';

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    purpose: {
      type: String,
      required: true,
      enum: Object.values(OTP_PURPOSES),
    },
    codeHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    sendCount: {
      type: Number,
      default: 1,
      min: 1,
    },
    sendWindowStart: {
      type: Date,
      default: Date.now,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  { timestamps: true }
);

otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

export const Otp = mongoose.model('Otp', otpSchema);
