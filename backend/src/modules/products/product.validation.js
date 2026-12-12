// src/modules/products/product.validation.js
import { z } from 'zod';

const featuresField = z
  .union([
    z.array(z.string().trim().min(1).max(200)),
    z.string().transform((s) =>
      s
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    ),
  ])
  .optional()
  .default([]);

const safeImageUrl = z
  .string()
  .trim()
  .max(1000)
  .refine(
    (v) => v === '' || v.startsWith('/uploads/') || /^https?:\/\//i.test(v),
    'Image must be an http(s) URL or /uploads/ path.'
  )
  .optional()
  .default('');

export const createProductSchema = z.object({
  categoryId: z.string().trim().min(1, 'Category is required.'),
  title: z.string().trim().min(1, 'Title is required.').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  features: featuresField,
  price: z.coerce.number().positive('Price must be greater than 0.'),
  discount: z.coerce
    .number()
    .min(0, 'Discount must be between 0 and 90.')
    .max(90, 'Discount must be between 0 and 90.')
    .optional()
    .default(0),
  stock: z.coerce.number().int().min(0).optional().default(100),
  image: safeImageUrl,
  isActive: z.boolean().optional().default(true),
});

export const updateProductSchema = createProductSchema.partial();

export const listProductsQuerySchema = z.object({
  category: z.string().trim().optional(),
  categoryId: z.string().trim().optional(),
  q: z.string().trim().optional(),
  search: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  onSale: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z
    .enum(['featured', 'az', 'za', 'price-asc', 'price-desc', 'latest', 'oldest'])
    .optional()
    .default('featured'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
