// src/api/orders.js
import { apiRequest, resolveAssetUrl } from './client';

const normalizeOrder = (order) =>
  order
    ? {
        ...order,
        items: (order.items ?? []).map((item) => ({
          ...item,
          image: resolveAssetUrl(item.image),
        })),
      }
    : order;

export const placeOrder = async (payload) => {
  const data = await apiRequest('/api/orders', {
    method: 'POST',
    body: payload,
    auth: 'customer',
  });
  return normalizeOrder(data.order);
};

export const getMyOrders = async () => {
  const data = await apiRequest('/api/orders', { auth: 'customer' });
  return (data.orders ?? []).map(normalizeOrder);
};

export const cancelOrder = async (id) => {
  const data = await apiRequest(`/api/orders/${id}/cancel`, {
    method: 'PATCH',
    auth: 'customer',
  });
  return normalizeOrder(data.order);
};

export const payOrder = async (id, payload) => {
  const data = await apiRequest(`/api/orders/${id}/pay`, {
    method: 'PATCH',
    body: payload,
    auth: 'customer',
  });
  return normalizeOrder(data.order);
};

export const trackOrder = async (orderNumber) => {
  const clean = encodeURIComponent(String(orderNumber).trim());
  const data = await apiRequest(`/api/orders/track/${clean}`);
  return data.order;
};

export const getAdminOrders = async (status) => {
  const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
  const data = await apiRequest(`/api/admin/orders${qs}`, { auth: 'admin' });
  return (data.orders ?? []).map(normalizeOrder);
};

export const updateAdminOrderStatus = async (id, status) => {
  const data = await apiRequest(`/api/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: { status },
    auth: 'admin',
  });
  return normalizeOrder(data.order);
};

export const updateAdminOrderPaymentStatus = async (id, paymentStatus) => {
  const data = await apiRequest(`/api/admin/orders/${id}/payment`, {
    method: 'PATCH',
    body: { paymentStatus },
    auth: 'admin',
  });
  return normalizeOrder(data.order);
};

export const deleteAdminOrder = (id) =>
  apiRequest(`/api/admin/orders/${id}`, {
    method: 'DELETE',
    auth: 'admin',
  });
