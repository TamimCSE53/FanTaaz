// src/modules/orders/order.controller.js
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as orderService from './order.service.js';

export const create = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user._id, req.body);
  res.status(201).json({ success: true, data: { order } });
});

export const listMine = asyncHandler(async (req, res) => {
  const orders = await orderService.listUserOrders(req.user._id);
  res.status(200).json({ success: true, data: { orders } });
});

export const getMine = asyncHandler(async (req, res) => {
  const order = await orderService.getUserOrder(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { order } });
});

export const track = asyncHandler(async (req, res) => {
  const order = await orderService.trackOrderPublic(req.params.orderNumber);
  res.status(200).json({ success: true, data: { order } });
});

export const cancelMine = asyncHandler(async (req, res) => {
  const order = await orderService.cancelUserOrder(req.user._id, req.params.id);
  res.status(200).json({ success: true, data: { order } });
});

export const payMine = asyncHandler(async (req, res) => {
  const order = await orderService.payUserOrder(req.user._id, req.params.id, req.body);
  res.status(200).json({ success: true, data: { order } });
});

export const listAdmin = asyncHandler(async (req, res) => {
  const orders = await orderService.listAllOrders(req.validated?.query);
  res.status(200).json({ success: true, data: { orders } });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.body.status);
  res.status(200).json({ success: true, data: { order } });
});

export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderPaymentStatus(
    req.params.id,
    req.body.paymentStatus
  );
  res.status(200).json({ success: true, data: { order } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await orderService.deleteOrder(req.params.id);
  res.status(200).json({ success: true, data: result });
});
