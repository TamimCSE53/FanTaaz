// src/utils/format.js

export const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
export const MAX_CART_QTY = 10;

export const getId = (item) => item?.id ?? item?._id;

export const getProductCategoryId = (product) =>
  product?.categoryId ?? getId(product?.category);

export const money = (n) => `৳${(Number(n) || 0).toLocaleString('en-BD')}`;

export const priceAfterDiscount = (productOrPrice, discountArg = 0) => {
  const isObj = typeof productOrPrice === 'object' && productOrPrice !== null;
  const rawPrice = Number(isObj ? productOrPrice.price : productOrPrice) || 0;
  const rawDiscount = Number(isObj ? productOrPrice.discount : discountArg) || 0;
  const clampedDiscount = Math.min(100, Math.max(0, rawDiscount));
  return Math.round(rawPrice * (1 - clampedDiscount / 100));
};

export const toTimestamp = (value) => {
  if (!value) return 0;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) ? 0 : ts;
};
