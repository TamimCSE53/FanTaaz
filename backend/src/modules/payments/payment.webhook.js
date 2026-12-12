// src/modules/payments/payment.webhook.js
import crypto from 'node:crypto';
import express, { Router } from 'express';
import { env } from '../../config/env.js';
import { Order } from '../../models/Order.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();

const verifyWebhookSignature = (rawBuffer, signatureHeader) => {
  if (!env.PAYMENT_WEBHOOK_SECRET) {
    if (env.isProduction) {
      throw ApiError.unavailable('Webhook verification secret is not configured.');
    }
    return;
  }

  const provided = String(signatureHeader ?? '').trim();
  const expected = crypto
    .createHmac('sha256', env.PAYMENT_WEBHOOK_SECRET)
    .update(rawBuffer)
    .digest('hex');

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw ApiError.unauthorized('Invalid webhook signature.');
  }
};

router.post(
  '/',
  express.raw({ type: 'application/json', limit: '100kb' }),
  asyncHandler(async (req, res) => {
    const rawBuffer = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(JSON.stringify(req.body ?? {}));

    verifyWebhookSignature(rawBuffer, req.get('x-webhook-signature'));

    let event;
    try {
      event = JSON.parse(rawBuffer.toString('utf8'));
    } catch {
      throw ApiError.badRequest('Invalid webhook JSON payload.');
    }

    const orderNumber = String(event?.orderNumber ?? '').trim().toUpperCase();
    const paymentStatus = event?.paymentStatus;
    const paymentRef = String(event?.paymentRef ?? '').trim();

    if (!orderNumber || !['paid', 'failed', 'refunded'].includes(paymentStatus)) {
      throw ApiError.badRequest('Webhook requires orderNumber and valid paymentStatus.');
    }

    const order = await Order.findOneAndUpdate(
      { orderNumber },
      { paymentStatus, ...(paymentRef && { paymentRef }) },
      { new: true }
    );
    if (!order) throw ApiError.notFound('Order not found.');

    res.status(200).json({
      success: true,
      data: { orderNumber: order.orderNumber, paymentStatus: order.paymentStatus },
    });
  })
);

export default router;
