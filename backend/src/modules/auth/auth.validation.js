// src/modules/auth/auth.validation.js
import { z } from 'zod';
import { OTP_PURPOSES } from '../../constants/otp.js';

const emailField = z.email('Enter a valid email address.').transform((v) => v.trim().toLowerCase());
const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must be at most 128 characters.');
const otpCodeField = z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit code.');

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(100),
  email: emailField,
  password: passwordField,
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

export const verifySchema = z.object({
  email: emailField,
  code: otpCodeField,
  purpose: z.enum([OTP_PURPOSES.SIGNUP]).optional(),
});

export const resendOtpSchema = z.object({
  email: emailField,
  purpose: z.enum([OTP_PURPOSES.SIGNUP, OTP_PURPOSES.FORGOT_PASSWORD]),
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const verifyResetCodeSchema = z.object({
  email: emailField,
  code: otpCodeField,
});

export const resetPasswordSchema = z
  .object({
    resetToken: z.string().min(1).optional(),
    email: emailField.optional(),
    code: otpCodeField.optional(),
    password: passwordField.optional(),
    newPassword: passwordField.optional(),
  })
  .refine((d) => Boolean(d.password || d.newPassword), {
    message: 'New password is required (at least 8 characters).',
  })
  .refine((d) => Boolean(d.resetToken || (d.email && d.code)), {
    message: 'Provide either resetToken or both email and 6-digit code.',
  });

export const refreshSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});
