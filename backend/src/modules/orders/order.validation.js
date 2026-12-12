// src/modules/orders/order.validation.js
import { z } from 'zod';
import { ORDER_STATUS } from '../../constants/orderStatus.js';

export const createOrderSchema = z.object({
  shippingAddress: z.object({
    fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
    phone: z
      .string()
      .trim()
      .regex(/^\+?\d[\d\s-]{6,}$/, 'Enter a valid phone number.'),
    line1: z.string().trim().min(3, 'Enter your street address.').max(240),
    city: z.string().trim().min(2, 'Enter your city.').max(100),
  }),
  paymentMethod: z.enum(['cod', 'card', 'bkash'], {
    message: 'Payment method must be cod, card, or bkash.',
  }),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(Object.values(ORDER_STATUS)),
});

export const listOrdersQuerySchema = z.object({
  status: z.enum(Object.values(ORDER_STATUS)).optional(),
});
