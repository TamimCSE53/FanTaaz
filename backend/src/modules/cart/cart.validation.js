// src/modules/cart/cart.validation.js
import { z } from 'zod';
import { CART } from '../../constants/cart.js';

export const addCartItemSchema = z.object({
  productId: z.string().trim().min(1, 'Product ID is required.'),
  qty: z.coerce.number().int().min(1).max(CART.MAX_QTY_PER_ITEM).optional().default(1),
});

export const setCartQtySchema = z.object({
  qty: z.coerce.number().int().min(0).max(CART.MAX_QTY_PER_ITEM),
});
