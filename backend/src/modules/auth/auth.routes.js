// src/modules/auth/auth.routes.js
import { Router } from 'express';
import { authRateLimit, otpRateLimit } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { parseImageUpload } from '../../middleware/upload.js';
import { validate } from '../../middleware/validate.js';
import { changePasswordSchema, updateProfileSchema } from '../users/profile.service.js';
import * as controller from './auth.controller.js';
import {
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  resendOtpSchema,
  resetPasswordSchema,
  signupSchema,
  verifyResetCodeSchema,
  verifySchema,
} from './auth.validation.js';

const router = Router();

router.post('/signup', authRateLimit, validate({ body: signupSchema }), controller.signup);
router.post('/login', authRateLimit, validate({ body: loginSchema }), controller.login);
router.post('/verify', otpRateLimit, validate({ body: verifySchema }), controller.verify);
router.post('/resend-otp', otpRateLimit, validate({ body: resendOtpSchema }), controller.resendOtp);

router.post(
  '/forgot-password',
  otpRateLimit,
  validate({ body: forgotPasswordSchema }),
  controller.forgotPassword
);
router.post(
  '/verify-reset-code',
  otpRateLimit,
  validate({ body: verifyResetCodeSchema }),
  controller.verifyResetCode
);
router.post(
  '/reset-password',
  authRateLimit,
  validate({ body: resetPasswordSchema }),
  controller.resetPassword
);

router.post('/refresh', authRateLimit, validate({ body: refreshSchema }), controller.refresh);
router.post('/logout', controller.logout);
router.get('/me', requireAuth, controller.me);
router.patch('/profile', requireAuth, validate({ body: updateProfileSchema }), controller.updateProfile);
router.post('/avatar', requireAuth, parseImageUpload, controller.uploadAvatar);
router.patch('/password', requireAuth, validate({ body: changePasswordSchema }), controller.updatePassword);

export default router;
