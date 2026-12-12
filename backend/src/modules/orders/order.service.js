// src/modules/orders/order.service.js
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { logger } from '../../config/logger.js';
import { ALLOWED_STATUS_TRANSITIONS, ORDER_STATUS } from '../../constants/orderStatus.js';
import { Cart } from '../../models/Cart.js';
import { Order } from '../../models/Order.js';
import { Product } from '../../models/Product.js';
import { User } from '../../models/User.js';
import {
  sendAdminPaymentNotificationEmail,
  sendOrderStatusEmail,
} from '../../services/email.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { calculateShippingCents, fromCents, priceAfterDiscount, toCents } from '../../utils/money.js';

const notifyOrderStatus = async (user, order, status) => {
  if (!user?.email) return;
  try {
    await sendOrderStatusEmail({
      to: user.email,
      customerName: user.name,
      orderNumber: order.orderNumber,
      status,
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
      paymentStatus: order.paymentStatus,
      items: order.items,
    });
  } catch (err) {
    logger.warn({ err, orderNumber: order.orderNumber, status }, 'Order status email failed');
  }
};

const notifyAdminPayment = async (customer, order) => {
  try {
    const result = await sendAdminPaymentNotificationEmail({ customer, order });
    if (result?.sent) {
      order.qrMailSent = true;
      order.qrMailSentAt = new Date();
      await order.save();
    }
  } catch (err) {
    logger.warn({ err, orderNumber: order.orderNumber }, 'Admin payment notification email failed');
  }
};

const generateOrderNumber = () =>
  `WE-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

const findOrderByIdOrNumber = async (idOrNumber) => {
  const query = mongoose.isValidObjectId(idOrNumber)
    ? { _id: idOrNumber }
    : { orderNumber: String(idOrNumber).trim().toUpperCase() };
  const order = await Order.findOne(query);
  if (!order) throw ApiError.notFound('Order not found.');
  return order;
};

const restoreStock = async (items) => {
  await Promise.all(
    items.map((item) =>
      Product.updateOne({ _id: item.product }, { $inc: { stock: item.qty } })
    )
  );
};

export const placeOrder = async (
  userId,
  { shippingAddress, paymentMethod, paidAmount = 0, paymentRef = '' }
) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  const activeLines = (cart?.items ?? []).filter((l) => l.product && l.product.isActive);

  if (activeLines.length === 0) {
    throw ApiError.badRequest('Your cart is empty.');
  }

  const decremented = [];
  try {
    const orderItems = [];
    let subtotalCents = 0;

    for (const line of activeLines) {
      const updated = await Product.findOneAndUpdate(
        { _id: line.product._id, isActive: true, stock: { $gte: line.qty } },
        { $inc: { stock: -line.qty } },
        { new: true }
      );

      if (!updated) {
        throw ApiError.conflict(`Insufficient stock for "${line.product.title}".`);
      }

      decremented.push({ product: updated._id, qty: line.qty });

      const unitPrice = priceAfterDiscount(updated.price, updated.discount);
      subtotalCents += toCents(unitPrice) * line.qty;

      orderItems.push({
        product: updated._id,
        title: updated.title,
        image: updated.image,
        unitPrice,
        qty: line.qty,
      });
    }

    const shippingCents = calculateShippingCents(subtotalCents, true);
    const totalCents = subtotalCents + shippingCents;

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: userId,
      items: orderItems,
      subtotal: fromCents(subtotalCents),
      shipping: fromCents(shippingCents),
      total: fromCents(totalCents),
      shippingAddress,
      paymentMethod,
      paymentStatus: 'pending',
      paidAmount: paymentMethod === 'qr' ? Number(paidAmount) || 0 : 0,
      paymentRef: String(paymentRef || '').trim(),
      qrSubmittedAt: paymentMethod === 'qr' ? new Date() : null,
      status: ORDER_STATUS.PROCESSING,
    });

    await Cart.updateOne({ user: userId }, { $set: { items: [] } });
    const customer = await User.findById(userId).select('name email');
    await notifyOrderStatus(customer, order, ORDER_STATUS.PROCESSING);

    if (paymentMethod === 'qr') {
      await notifyAdminPayment(customer, order);
    }

    return order.toJSON();
  } catch (err) {
    if (decremented.length > 0) {
      await restoreStock(decremented);
    }
    throw err;
  }
};

export const listUserOrders = async (userId) => {
  const orders = await Order.find({ user: userId }).sort({ createdAt: -1 });
  return orders.map((o) => o.toJSON());
};

export const getUserOrder = async (userId, idOrNumber) => {
  const order = await findOrderByIdOrNumber(idOrNumber);
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('You do not have access to this order.');
  }
  return order.toJSON();
};

export const trackOrderPublic = async (orderNumber) => {
  const order = await findOrderByIdOrNumber(orderNumber);
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paidAmount: order.paidAmount ?? 0,
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    itemCount: order.items.reduce((sum, i) => sum + i.qty, 0),
    items: order.items.map((i) => ({
      title: i.title,
      qty: i.qty,
      unitPrice: i.unitPrice,
      amount: i.unitPrice * i.qty,
    })),
    createdAt: order.createdAt,
  };
};

export const cancelUserOrder = async (userId, idOrNumber) => {
  const order = await findOrderByIdOrNumber(idOrNumber);
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('You do not have access to this order.');
  }

  const allowed = ALLOWED_STATUS_TRANSITIONS[order.status] ?? [];
  if (!allowed.includes(ORDER_STATUS.CANCELLED)) {
    throw ApiError.badRequest(`Orders with status "${order.status}" cannot be cancelled.`);
  }

  order.status = ORDER_STATUS.CANCELLED;
  await order.save();
  await restoreStock(order.items);

  const customer = await User.findById(order.user).select('name email');
  await notifyOrderStatus(customer, order, ORDER_STATUS.CANCELLED);

  return order.toJSON();
};

export const listAllOrders = async (filters = {}) => {
  const query = {};
  if (filters.status) query.status = filters.status;
  const orders = await Order.find(query)
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  return orders.map((o) => o.toJSON());
};

export const updateOrderStatus = async (idOrNumber, nextStatus) => {
  const order = await findOrderByIdOrNumber(idOrNumber);
  const allowed = ALLOWED_STATUS_TRANSITIONS[order.status] ?? [];

  if (!allowed.includes(nextStatus)) {
    throw ApiError.badRequest(
      `Cannot transition order from "${order.status}" to "${nextStatus}".`
    );
  }

  order.status = nextStatus;
  if (nextStatus === ORDER_STATUS.DELIVERED && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }
  await order.save();

  if (nextStatus === ORDER_STATUS.CANCELLED) {
    await restoreStock(order.items);
  }

  await order.populate('user', 'name email');
  await notifyOrderStatus(order.user, order, nextStatus);

  return order.toJSON();
};

export const updateOrderPaymentStatus = async (idOrNumber, paymentStatus) => {
  const order = await findOrderByIdOrNumber(idOrNumber);
  order.paymentStatus = paymentStatus;
  await order.save();
  return order.toJSON();
};

export const payUserOrder = async (
  userId,
  idOrNumber,
  { paymentMethod, paidAmount = 0, paymentRef = '', bkashNumber = '', cardLast4 = '' }
) => {
  const order = await findOrderByIdOrNumber(idOrNumber);
  if (order.user.toString() !== userId.toString()) {
    throw ApiError.forbidden('You do not have access to this order.');
  }
  if (order.status === ORDER_STATUS.CANCELLED) {
    throw ApiError.badRequest('Cancelled orders cannot be paid.');
  }
  if (order.paymentStatus === 'paid') {
    throw ApiError.badRequest('This order is already paid.');
  }

  order.paymentMethod = paymentMethod;

  if (paymentMethod === 'qr') {
    order.paidAmount = Number(paidAmount) || 0;
    order.paymentRef = String(paymentRef || '').trim();
    order.paymentStatus = 'pending';
    order.qrSubmittedAt = new Date();
    order.qrMailSent = false;
    order.qrMailSentAt = null;
    await order.save();

    const customer = await User.findById(userId).select('name email');
    await notifyAdminPayment(customer, order);
  } else {
    order.paidAmount = order.total;
    order.paymentStatus = 'paid';
    order.paymentRef =
      paymentMethod === 'bkash'
        ? `BKASH ${bkashNumber}`
        : cardLast4
          ? `CARD ****${cardLast4}`
          : String(paymentRef || 'CARD').trim();
    await order.save();
  }

  return order.toJSON();
};

export const deleteOrder = async (idOrNumber) => {
  const order = await findOrderByIdOrNumber(idOrNumber);
  if (order.status === ORDER_STATUS.PROCESSING) {
    await restoreStock(order.items ?? []);
  }
  await Order.deleteOne({ _id: order._id });
  return {
    deletedId: order._id.toString(),
    orderNumber: order.orderNumber,
  };
};
