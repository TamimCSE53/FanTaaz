// src/utils/money.js
import { PRICING } from '../constants/pricing.js';

export const toCents = (amount) => Math.round((Number(amount) || 0) * 100);

export const fromCents = (cents) => Math.round(Number(cents) || 0) / 100;

export const priceAfterDiscount = (price, discount = 0) => {
  const rawPrice = Number(price) || 0;
  const clamped = Math.min(90, Math.max(0, Number(discount) || 0));
  return Math.round(rawPrice * (1 - clamped / 100));
};

export const calculateShippingCents = (subtotalCents, hasItems = true) => {
  if (!hasItems || subtotalCents <= 0) return 0;
  return subtotalCents >= PRICING.FREE_SHIPPING_OVER_CENTS ? 0 : PRICING.SHIPPING_FEE_CENTS;
};
