// src/api/catalog.js
import { apiRequest, resolveAssetUrl, stripApiBase } from './client';

const normalizeProduct = (p) =>
  p ? { ...p, image: resolveAssetUrl(p.image) } : p;

const normalizeSlide = (s) =>
  s ? { ...s, image: resolveAssetUrl(s.image) } : s;

export const getCategories = async () => {
  const data = await apiRequest('/api/categories');
  return data.categories ?? [];
};

export const getProducts = async (params = {}) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const query = qs.toString();
  const data = await apiRequest(`/api/products${query ? `?${query}` : ''}`);
  return (data.products ?? []).map(normalizeProduct);
};

export const getHeroSlides = async () => {
  const data = await apiRequest('/api/hero-slides');
  return (data.heroSlides ?? []).map(normalizeSlide);
};

export const getAnnouncements = async () => {
  const data = await apiRequest('/api/announcements');
  return data.announcements ?? [];
};

// Admin catalog & management endpoints
export const getAdminCategories = async () => {
  const data = await apiRequest('/api/admin/categories', { auth: 'admin' });
  return data.categories ?? [];
};

export const createCategory = async (name) => {
  const data = await apiRequest('/api/admin/categories', {
    method: 'POST',
    body: { name },
    auth: 'admin',
  });
  return data.category;
};

export const deleteCategory = (id) =>
  apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE', auth: 'admin' });

export const getAdminProducts = async () => {
  const data = await apiRequest('/api/admin/products?limit=100', { auth: 'admin' });
  return (data.products ?? []).map(normalizeProduct);
};

export const createProduct = async (payload) => {
  const data = await apiRequest('/api/admin/products', {
    method: 'POST',
    body: { ...payload, image: stripApiBase(payload.image) },
    auth: 'admin',
  });
  return normalizeProduct(data.product);
};

export const updateProduct = async (id, payload) => {
  const data = await apiRequest(`/api/admin/products/${id}`, {
    method: 'PATCH',
    body: { ...payload, image: stripApiBase(payload.image) },
    auth: 'admin',
  });
  return normalizeProduct(data.product);
};

export const deleteProduct = (id) =>
  apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', auth: 'admin' });

export const getAdminHeroSlides = async () => {
  const data = await apiRequest('/api/admin/hero-slides', { auth: 'admin' });
  return (data.heroSlides ?? []).map(normalizeSlide);
};

export const createHeroSlide = async (payload) => {
  const data = await apiRequest('/api/admin/hero-slides', {
    method: 'POST',
    body: { ...payload, image: stripApiBase(payload.image) },
    auth: 'admin',
  });
  return normalizeSlide(data.slide);
};

export const updateHeroSlide = async (id, payload) => {
  const data = await apiRequest(`/api/admin/hero-slides/${id}`, {
    method: 'PATCH',
    body: { ...payload, image: stripApiBase(payload.image) },
    auth: 'admin',
  });
  return normalizeSlide(data.slide);
};

export const deleteHeroSlide = (id) =>
  apiRequest(`/api/admin/hero-slides/${id}`, { method: 'DELETE', auth: 'admin' });

export const getAdminAnnouncements = async () => {
  const data = await apiRequest('/api/admin/announcements', { auth: 'admin' });
  return data.announcements ?? [];
};

export const createAnnouncement = async (text) => {
  const data = await apiRequest('/api/admin/announcements', {
    method: 'POST',
    body: { text, active: true },
    auth: 'admin',
  });
  return data.announcement;
};

export const toggleAnnouncement = async (id) => {
  const data = await apiRequest(`/api/admin/announcements/${id}/toggle`, {
    method: 'PATCH',
    auth: 'admin',
  });
  return data.announcement;
};

export const deleteAnnouncement = (id) =>
  apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE', auth: 'admin' });

export const getAdminUsers = async () => {
  const data = await apiRequest('/api/admin/users', { auth: 'admin' });
  return data.users ?? [];
};

export const deleteUser = (id) =>
  apiRequest(`/api/admin/users/${id}`, { method: 'DELETE', auth: 'admin' });

export const uploadImage = async (file) => {
  const data = await apiRequest('/api/admin/uploads', {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
    rawBody: true,
    auth: 'admin',
  });
  return resolveAssetUrl(data.url);
};
