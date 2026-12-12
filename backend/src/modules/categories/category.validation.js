// src/modules/categories/category.validation.js
import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required.').max(80),
});

export const updateCategorySchema = createCategorySchema;
