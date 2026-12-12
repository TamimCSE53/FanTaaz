// src/modules/payments/payment.routes.js
import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { PRICING } from '../../constants/pricing.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import { Order } from '../../models/Order.js';
import { ApiError } from '../../utils/ApiError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();

const intentSchema = z.object({
  orderId: z.string().trim().min(1, 'Order ID is required.'),
});

router.post(
  '/intent',
  requireAuth,
  validate({ body: intentSchema }),
  asyncHandler(async (req, res) => {
    const { orderId } = req.body;
    const query = mongoose.isValidObjectId(orderId)
      ? { _id: orderId }
      : { orderNumber: orderId.toUpperCase() };

    const order = await Order.findOne(query);
    if (!order) throw ApiError.notFound('Order not found.');
    if (order.user.toString() !== req.user._id.toString()) {
      throw ApiError.forbidden('You do not have access to this order.');
    }

    res.status(200).json({
      success: true,
      data: {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        amount: order.total,
        currency: PRICING.CURRENCY,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
      },
    });
  })
);

export default router;
