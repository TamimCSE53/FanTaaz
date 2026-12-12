// src/middleware/validate.js
import { ApiError } from '../utils/ApiError.js';

export const validate = (schemas = {}) => (req, res, next) => {
  const validated = {};

  for (const part of ['params', 'query', 'body']) {
    const schema = schemas[part];
    if (!schema) continue;

    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(ApiError.badRequest(details[0]?.message || 'Invalid request data.', details));
    }

    validated[part] = result.data;
    if (part === 'body') {
      req.body = result.data;
    }
  }

  req.validated = validated;
  return next();
};
