// src/modules/cart/cart.service.js
import mongoose from 'mongoose';
import { CART } from '../../constants/cart.js';
import { Cart } from '../../models/Cart.js';
import { Product } from '../../models/Product.js';
import { ApiError } from '../../utils/ApiError.js';
import { calculateShippingCents, fromCents, priceAfterDiscount, toCents } from '../../utils/money.js';

const formatCart = (cartDoc) => {
  const rawItems = cartDoc?.items ?? [];
  const items = [];
  let subtotalCents = 0;
  let originalCents = 0;
  let count = 0;

  for (const line of rawItems) {
    if (!line.product || !line.product.isActive) continue;
    const qty = Math.min(Math.max(Number(line.qty) || 1, 1), CART.MAX_QTY_PER_ITEM);
    const unitPrice = priceAfterDiscount(line.product.price, line.product.discount);

    subtotalCents += toCents(unitPrice) * qty;
    originalCents += toCents(line.product.price) * qty;
    count += qty;

    items.push({
      productId: line.product._id.toString(),
      qty,
      product: line.product.toJSON(),
    });
  }

  const shippingCents = calculateShippingCents(subtotalCents, items.length > 0);
  const totalCents = subtotalCents + shippingCents;
  const savingsCents = Math.max(0, originalCents - subtotalCents);

  return {
    items,
    count,
    subtotal: fromCents(subtotalCents),
    originalTotal: fromCents(originalCents),
    savings: fromCents(savingsCents),
    shipping: fromCents(shippingCents),
    total: fromCents(totalCents),
  };
};

const loadPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    populate: { path: 'category', select: 'name slug' },
  });
  return cart;
};

const ensureValidProduct = async (productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw ApiError.badRequest('Invalid product ID.');
  }
  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) throw ApiError.notFound('Product not found.');
  if (product.stock <= 0) throw ApiError.badRequest('This product is currently out of stock.');
  return product;
};

export const getCart = async (userId) => {
  const cart = await loadPopulatedCart(userId);
  return formatCart(cart);
};

export const addItem = async (userId, { productId, qty = 1 }) => {
  const product = await ensureValidProduct(productId);
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({
      user: userId,
      items: [{ product: product._id, qty: Math.min(qty, CART.MAX_QTY_PER_ITEM) }],
    });
  } else {
    const existing = cart.items.find((i) => i.product.toString() === product._id.toString());
    if (existing) {
      existing.qty = Math.min(existing.qty + qty, CART.MAX_QTY_PER_ITEM);
    } else {
      cart.items.push({ product: product._id, qty: Math.min(qty, CART.MAX_QTY_PER_ITEM) });
    }
    await cart.save();
  }

  return getCart(userId);
};

export const setItemQty = async (userId, productId, qty) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw ApiError.badRequest('Invalid product ID.');
  }

  if (qty <= 0) {
    return removeItem(userId, productId);
  }

  await ensureValidProduct(productId);
  const clampedQty = Math.min(qty, CART.MAX_QTY_PER_ITEM);
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [{ product: productId, qty: clampedQty }] });
  } else {
    const existing = cart.items.find((i) => i.product.toString() === String(productId));
    if (existing) {
      existing.qty = clampedQty;
    } else {
      cart.items.push({ product: productId, qty: clampedQty });
    }
    await cart.save();
  }

  return getCart(userId);
};

export const removeItem = async (userId, productId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw ApiError.badRequest('Invalid product ID.');
  }
  await Cart.updateOne(
    { user: userId },
    { $pull: { items: { product: productId } } }
  );
  return getCart(userId);
};

export const clearCart = async (userId) => {
  await Cart.updateOne({ user: userId }, { $set: { items: [] } });
  return formatCart(null);
};
