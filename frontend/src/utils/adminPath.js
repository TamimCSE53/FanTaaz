// src/utils/adminPath.js
const raw = String(import.meta.env.VITE_ADMIN_PATH || '/admin').trim();
const cleaned = `/${raw.replace(/^\/+|\/+$/g, '')}`;

export const ADMIN_BASE = cleaned === '/' ? '/admin' : cleaned;
export const ADMIN_LOGIN_PATH = `${ADMIN_BASE}/login`;

export const adminRoute = (sub = '') => {
  const cleanSub = String(sub).replace(/^\/+/, '');
  return cleanSub ? `${ADMIN_BASE}/${cleanSub}` : ADMIN_BASE;
};

export const isAdminPath = (pathname = '') =>
  pathname === ADMIN_BASE || pathname.startsWith(`${ADMIN_BASE}/`);
