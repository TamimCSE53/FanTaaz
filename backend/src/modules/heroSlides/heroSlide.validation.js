// src/modules/heroSlides/heroSlide.validation.js
import { z } from 'zod';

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

export const createHeroSlideSchema = z.object({
  eyebrow: z.string().trim().max(60).optional().default(''),
  title: z.string().trim().min(1, 'Title is required.').max(160),
  subtitle: z.string().trim().max(500).optional().default(''),
  cta: z.string().trim().max(60).optional().default(''),
  categoryId: z.string().trim().nullable().optional(),
  image: safeImageUrl,
  gradient: z
    .string()
    .trim()
    .max(120)
    .optional()
    .default('from-indigo-700 via-violet-700 to-fuchsia-700'),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const updateHeroSlideSchema = createHeroSlideSchema.partial();
