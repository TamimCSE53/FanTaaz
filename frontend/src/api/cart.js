// src/api/cart.js
import { apiRequest, resolveAssetUrl } from './client';

const normalizeCart = (cart) => ({
  items: (cart?.items ?? []).map((item) => ({
    ...item,
    product: item.product
      ? { ...item.product, image: resolveAssetUrl(item.product.image) }
      : item.product,
  })),
  count: cart?.count ?? 0,
  subtotal: cart?.subtotal ?? 0,
  originalTotal: cart?.originalTotal ?? 0,
  savings: cart?.savings ?? 0,
  shipping: cart?.shipping ?? 0,
  total: cart?.total ?? 0,
});

export const getCart = async () => {
  const data = await apiRequest('/api/cart', { auth: 'customer' });
  return normalizeCart(data.cart);
};

export const addCartItem = async (productId, qty = 1) => {
  const data = await apiRequest('/api/cart/items', {
    method: 'POST',
    body: { productId, qty },
    auth: 'customer',
  });
  return normalizeCart(data.cart);
};

export const setCartQty = async (productId, qty) => {
  const data = await apiRequest(`/api/cart/items/${productId}`, {
    method: 'PATCH',
    body: { qty },
    auth: 'customer',
  });
  return normalizeCart(data.cart);
};

export const removeCartItem = async (productId) => {
  const data = await apiRequest(`/api/cart/items/${productId}`, {
    method: 'DELETE',
    auth: 'customer',
  });
  return normalizeCart(data.cart);
};

export const clearCart = async () => {
  const data = await apiRequest('/api/cart', {
    method: 'DELETE',
    auth: 'customer',
  });
  return normalizeCart(data.cart);
};
