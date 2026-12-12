// src/modules/adminAuth/adminAuth.validation.js
import { z } from 'zod';

const emailField = z.email('Enter a valid email address.').transform((v) => v.trim().toLowerCase());

export const adminLoginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

export const adminVerifySchema = z.object({
  email: emailField,
  code: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit code.'),
});

export const adminResendSchema = z.object({
  email: emailField,
});
