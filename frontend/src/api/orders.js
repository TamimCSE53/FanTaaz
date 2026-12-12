// src/api/orders.js
import { apiRequest } from './client';

export const placeOrder = async (payload) => {
  const data = await apiRequest('/api/orders', {
    method: 'POST',
    body: payload,
    auth: 'customer',
  });
  return data.order;
};

export const getMyOrders = async () => {
  const data = await apiRequest('/api/orders', { auth: 'customer' });
  return data.orders ?? [];
};

export const trackOrder = async (orderNumber) => {
  const clean = encodeURIComponent(String(orderNumber).trim());
  const data = await apiRequest(`/api/orders/track/${clean}`);
  return data.order;
};
