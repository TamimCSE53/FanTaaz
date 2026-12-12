// src/modules/products/product.controller.js
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as productService from './product.service.js';

export const listPublic = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(req.validated?.query, { includeInactive: false });
  res.status(200).json({ success: true, data: result });
});

export const getOnePublic = asyncHandler(async (req, res) => {
  const product = await productService.getProduct(req.params.id, { onlyActive: true });
  res.status(200).json({ success: true, data: { product } });
});

export const listAdmin = asyncHandler(async (req, res) => {
  const result = await productService.listProducts(req.validated?.query, { includeInactive: true });
  res.status(200).json({ success: true, data: result });
});

export const create = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body);
  res.status(201).json({ success: true, data: { product } });
});

export const update = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.status(200).json({ success: true, data: { product } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await productService.deleteProduct(req.params.id);
  res.status(200).json({ success: true, data: result });
});
