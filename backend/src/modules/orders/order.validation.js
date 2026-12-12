// src/modules/orders/order.validation.js
import { z } from 'zod';
import { ORDER_STATUS } from '../../constants/orderStatus.js';

export const createOrderSchema = z
  .object({
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Enter your full name.').max(120),
      phone: z
        .string()
        .trim()
        .regex(/^\+?\d[\d\s-]{6,}$/, 'Enter a valid phone number.'),
      line1: z.string().trim().min(3, 'Enter your street address.').max(240),
      city: z.string().trim().min(2, 'Enter your city.').max(100),
    }),
    paymentMethod: z.enum(['cod', 'card', 'bkash', 'qr'], {
      message: 'Payment method must be cod, card, bkash, or qr.',
    }),
    paidAmount: z.coerce.number().min(0).optional(),
    paymentRef: z.string().trim().max(120).optional().default(''),
  })
  .refine(
    (d) => d.paymentMethod !== 'qr' || (Number(d.paidAmount) > 0),
    { message: 'Enter the paid amount after scanning the QR code.', path: ['paidAmount'] }
  );

export const updateOrderStatusSchema = z.object({
  status: z.enum(Object.values(ORDER_STATUS)),
});

export const updatePaymentStatusSchema = z.object({
  paymentStatus: z.enum(['pending', 'paid', 'failed', 'refunded']),
});

export const listOrdersQuerySchema = z.object({
  status: z.enum(Object.values(ORDER_STATUS)).optional(),
});

export const payOrderSchema = z
  .object({
    paymentMethod: z.enum(['card', 'bkash', 'qr'], {
      message: 'Choose card, bkash, or qr to pay online.',
    }),
    paidAmount: z.coerce.number().min(0).optional(),
    paymentRef: z.string().trim().max(120).optional().default(''),
    bkashNumber: z.string().trim().optional(),
    cardLast4: z.string().trim().regex(/^\d{4}$/).optional(),
  })
  .refine((d) => d.paymentMethod !== 'qr' || Number(d.paidAmount) > 0, {
    message: 'Enter the paid amount after scanning the QR code.',
    path: ['paidAmount'],
  })
  .refine(
    (d) => d.paymentMethod !== 'bkash' || /^01\d{9}$/.test(String(d.bkashNumber ?? '').trim()),
    { message: 'Enter a valid bKash number (01XXXXXXXXX).', path: ['bkashNumber'] }
  );
