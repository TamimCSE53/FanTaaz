// src/modules/products/product.service.js
import mongoose from 'mongoose';
import { Cart } from '../../models/Cart.js';
import { Product } from '../../models/Product.js';
import { deleteUploadedImage } from '../../services/storage.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { priceAfterDiscount } from '../../utils/money.js';
import { slugify } from '../../utils/slugify.js';
import { resolveCategory } from '../categories/category.service.js';

const buildUniqueSlug = async (title, excludeId = null) => {
  const base = slugify(title) || 'product';
  let candidate = base;
  let suffix = 1;

  while (
    await Product.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
  return candidate;
};

const findProductDoc = async (idOrSlug, { onlyActive = false } = {}) => {
  const baseQuery = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).trim().toLowerCase() };

  const query = onlyActive ? { ...baseQuery, isActive: true } : baseQuery;
  const product = await Product.findOne(query).populate('category', 'name slug');
  if (!product) throw ApiError.notFound('Product not found.');
  return product;
};

export const listProducts = async (filters = {}, { includeInactive = false } = {}) => {
  const query = includeInactive ? {} : { isActive: true };

  const catFilter = filters.categoryId || filters.category;
  if (catFilter && catFilter !== 'all') {
    const category = await resolveCategory(catFilter);
    query.category = category._id;
  }

  if (filters.onSale) {
    query.discount = { $gt: 0 };
  }

  let products = await Product.find(query)
    .populate('category', 'name slug')
    .sort({ createdAt: -1 });

  const searchTerm = (filters.q || filters.search || '').trim().toLowerCase();
  if (searchTerm) {
    const terms = searchTerm.split(/\s+/).filter(Boolean);
    products = products.filter((p) => {
      const catName = p.category?.name ?? '';
      const haystack = `${p.title} ${catName} ${p.description}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    products = products.filter((p) => {
      const finalPrice = priceAfterDiscount(p.price, p.discount);
      if (filters.minPrice !== undefined && finalPrice < filters.minPrice) return false;
      if (filters.maxPrice !== undefined && finalPrice > filters.maxPrice) return false;
      return true;
    });
  }

  const sortKey = filters.sort || 'featured';
  if (sortKey === 'az') {
    products.sort((a, b) => a.title.localeCompare(b.title));
  } else if (sortKey === 'za') {
    products.sort((a, b) => b.title.localeCompare(a.title));
  } else if (sortKey === 'price-asc') {
    products.sort(
      (a, b) => priceAfterDiscount(a.price, a.discount) - priceAfterDiscount(b.price, b.discount)
    );
  } else if (sortKey === 'price-desc') {
    products.sort(
      (a, b) => priceAfterDiscount(b.price, b.discount) - priceAfterDiscount(a.price, a.discount)
    );
  } else if (sortKey === 'oldest') {
    products.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  } else if (sortKey === 'latest') {
    products.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  const total = products.length;
  const page = filters.page || 1;
  const limit = filters.limit || 50;
  const start = (page - 1) * limit;
  const paged = products.slice(start, start + limit).map((p) => p.toJSON());

  return {
    products: paged,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getProduct = async (idOrSlug, options = {}) => {
  const product = await findProductDoc(idOrSlug, options);
  return product.toJSON();
};

export const createProduct = async (payload) => {
  const category = await resolveCategory(payload.categoryId);
  const slug = await buildUniqueSlug(payload.title);

  const product = await Product.create({
    category: category._id,
    title: payload.title,
    slug,
    description: payload.description,
    features: payload.features,
    price: payload.price,
    discount: payload.discount,
    stock: payload.stock,
    image: payload.image,
    isActive: payload.isActive,
  });

  await product.populate('category', 'name slug');
  return product.toJSON();
};

export const updateProduct = async (idOrSlug, payload) => {
  const product = await findProductDoc(idOrSlug);
  const previousImage = product.image;

  if (payload.categoryId !== undefined) {
    const category = await resolveCategory(payload.categoryId);
    product.category = category._id;
  }
  if (payload.title !== undefined && payload.title !== product.title) {
    product.title = payload.title;
    product.slug = await buildUniqueSlug(payload.title, product._id);
  }
  if (payload.description !== undefined) product.description = payload.description;
  if (payload.features !== undefined) product.features = payload.features;
  if (payload.price !== undefined) product.price = payload.price;
  if (payload.discount !== undefined) product.discount = payload.discount;
  if (payload.stock !== undefined) product.stock = payload.stock;
  if (payload.image !== undefined) product.image = payload.image;
  if (payload.isActive !== undefined) product.isActive = payload.isActive;

  await product.save();
  await product.populate('category', 'name slug');

  if (payload.image !== undefined && previousImage && previousImage !== payload.image) {
    await deleteUploadedImage(previousImage);
  }

  return product.toJSON();
};

export const deleteProduct = async (idOrSlug) => {
  const product = await findProductDoc(idOrSlug);

  await Promise.all([
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Product.deleteOne({ _id: product._id }),
  ]);

  if (product.image) {
    await deleteUploadedImage(product.image);
  }

  return { deletedId: product._id.toString() };
};
