// src/api/client.js
const API_BASE = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const CUSTOMER_TOKEN_KEY = 'we_customer_token';
const ADMIN_TOKEN_KEY = 'we_admin_token';

const readToken = (key) => {
  try {
    return sessionStorage.getItem(key) || '';
  } catch {
    return '';
  }
};

const writeToken = (key, value) => {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore storage restriction errors
  }
};

export const tokenStore = {
  getCustomer: () => readToken(CUSTOMER_TOKEN_KEY),
  setCustomer: (t) => writeToken(CUSTOMER_TOKEN_KEY, t),
  getAdmin: () => readToken(ADMIN_TOKEN_KEY),
  setAdmin: (t) => writeToken(ADMIN_TOKEN_KEY, t),
  clearAll: () => {
    writeToken(CUSTOMER_TOKEN_KEY, '');
    writeToken(ADMIN_TOKEN_KEY, '');
  },
};

export const resolveAssetUrl = (url = '') => {
  if (!url) return '';
  if (url.startsWith('/uploads/') && API_BASE) {
    return `${API_BASE}${url}`;
  }
  return url;
};

export const stripApiBase = (url = '') => {
  if (!url || !API_BASE) return url;
  return url.startsWith(`${API_BASE}/uploads/`) ? url.slice(API_BASE.length) : url;
};

let refreshPromise = null;

const refreshCustomerToken = async () => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        tokenStore.setCustomer('');
        return null;
      }
      const json = await res.json().catch(() => null);
      const token = json?.data?.accessToken || '';
      tokenStore.setCustomer(token);
      return json?.data || null;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

export async function apiRequest(
  path,
  { method = 'GET', body, headers = {}, auth = 'none', rawBody = false, _retried = false } = {}
) {
  const finalHeaders = { ...headers };
  let payload = body;

  if (!rawBody && body !== undefined) {
    finalHeaders['Content-Type'] = finalHeaders['Content-Type'] || 'application/json';
    payload = JSON.stringify(body);
  }

  const token =
    auth === 'admin'
      ? tokenStore.getAdmin()
      : auth === 'customer'
        ? tokenStore.getCustomer()
        : '';

  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: payload,
  });

  if (res.status === 401 && auth === 'customer' && !_retried) {
    const refreshed = await refreshCustomerToken();
    if (refreshed?.accessToken) {
      return apiRequest(path, { method, body, headers, auth, rawBody, _retried: true });
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(json?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.details = json?.details;
    throw err;
  }

  return json?.data ?? json;
}
