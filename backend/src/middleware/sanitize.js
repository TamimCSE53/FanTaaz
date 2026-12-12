// src/middleware/sanitize.js
const isUnsafeKey = (key) => key.startsWith('$') || key.includes('.');

const cleanObject = (value) => {
  if (Array.isArray(value)) {
    return value.map(cleanObject);
  }
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (isUnsafeKey(key)) continue;
      out[key] = cleanObject(val);
    }
    return out;
  }
  return value;
};

export const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    req.body = cleanObject(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    for (const key of Object.keys(req.params)) {
      if (isUnsafeKey(key)) delete req.params[key];
    }
  }
  next();
};
