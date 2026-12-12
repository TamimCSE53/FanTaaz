// src/modules/cart/cart.controller.js
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as cartService from './cart.service.js';

export const get = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user._id);
  res.status(200).json({ success: true, data: { cart } });
});

export const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(req.user._id, req.body);
  res.status(200).json({ success: true, data: { cart } });
});

export const setQty = asyncHandler(async (req, res) => {
  const cart = await cartService.setItemQty(req.user._id, req.params.productId, req.body.qty);
  res.status(200).json({ success: true, data: { cart } });
});

export const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user._id, req.params.productId);
  res.status(200).json({ success: true, data: { cart } });
});

export const clear = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user._id);
  res.status(200).json({ success: true, data: { cart } });
});
