// src/constants/orderStatus.js
export const ORDER_STATUS = Object.freeze({
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

// Cancellation is allowed only before shipping. Delivered and cancelled orders are final.
export const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
});