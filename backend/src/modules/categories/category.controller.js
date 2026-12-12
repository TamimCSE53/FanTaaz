// src/modules/categories/category.controller.js
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as categoryService from './category.service.js';

export const listPublic = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories();
  res.status(200).json({ success: true, data: { categories } });
});

export const getOnePublic = asyncHandler(async (req, res) => {
  const category = await categoryService.resolveCategory(req.params.id);
  res.status(200).json({ success: true, data: { category: category.toJSON() } });
});

export const listAdmin = asyncHandler(async (req, res) => {
  const categories = await categoryService.listCategories({ includeCounts: true });
  res.status(200).json({ success: true, data: { categories } });
});

export const create = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({ success: true, data: { category } });
});

export const update = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.status(200).json({ success: true, data: { category } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await categoryService.deleteCategory(req.params.id);
  res.status(200).json({ success: true, data: result });
});
