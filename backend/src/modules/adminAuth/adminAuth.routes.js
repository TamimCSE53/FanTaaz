// src/modules/adminAuth/adminAuth.routes.js
import { Router } from 'express';
import { adminAuthRateLimit, otpRateLimit } from '../../middleware/rateLimit.js';
import { requireAdmin } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './adminAuth.controller.js';
import {
  adminLoginSchema,
  adminResendSchema,
  adminVerifySchema,
} from './adminAuth.validation.js';

const router = Router();

router.post('/login', adminAuthRateLimit, validate({ body: adminLoginSchema }), controller.login);
router.post('/verify', otpRateLimit, validate({ body: adminVerifySchema }), controller.verify);
router.post(
  '/resend-otp',
  otpRateLimit,
  validate({ body: adminResendSchema }),
  controller.resendOtp
);
router.post('/logout', controller.logout);
router.get('/me', requireAdmin, controller.me);

export default router;
