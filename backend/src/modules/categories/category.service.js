// src/modules/categories/category.service.js
import mongoose from 'mongoose';
import { Cart } from '../../models/Cart.js';
import { Category } from '../../models/Category.js';
import { HeroSlide } from '../../models/HeroSlide.js';
import { Product } from '../../models/Product.js';
import { ApiError } from '../../utils/ApiError.js';
import { slugify } from '../../utils/slugify.js';

export const resolveCategory = async (idOrSlug) => {
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: String(idOrSlug).trim().toLowerCase() };
  const category = await Category.findOne(query);
  if (!category) throw ApiError.notFound('Category not found.');
  return category;
};

export const listCategories = async ({ includeCounts = false } = {}) => {
  const categories = await Category.find().sort({ createdAt: 1 });
  if (!includeCounts) {
    return categories.map((c) => c.toJSON());
  }

  const counts = await Product.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((row) => [String(row._id), row.count]));

  return categories.map((c) => ({
    ...c.toJSON(),
    productCount: countMap.get(c._id.toString()) ?? 0,
  }));
};

export const createCategory = async ({ name }) => {
  const slug = slugify(name);
  if (!slug) throw ApiError.badRequest('Category name must contain letters or numbers.');

  const duplicate = await Category.exists({
    $or: [{ slug }, { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }],
  });
  if (duplicate) throw ApiError.conflict('That category already exists.');

  const category = await Category.create({ name, slug });
  return category.toJSON();
};

export const updateCategory = async (id, { name }) => {
  const category = await resolveCategory(id);
  const slug = slugify(name);
  if (!slug) throw ApiError.badRequest('Category name must contain letters or numbers.');

  const duplicate = await Category.exists({
    _id: { $ne: category._id },
    $or: [{ slug }, { name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }],
  });
  if (duplicate) throw ApiError.conflict('That category already exists.');

  category.name = name;
  category.slug = slug;
  await category.save();
  return category.toJSON();
};

export const deleteCategory = async (id) => {
  const category = await resolveCategory(id);
  const products = await Product.find({ category: category._id }).select('_id');
  const productIds = products.map((p) => p._id);

  if (productIds.length > 0) {
    await Promise.all([
      Cart.updateMany({}, { $pull: { items: { product: { $in: productIds } } } }),
      Product.deleteMany({ category: category._id }),
    ]);
  }

  await HeroSlide.updateMany({ category: category._id }, { $set: { category: null } });
  await Category.deleteOne({ _id: category._id });

  return { deletedId: category._id.toString(), deletedProducts: productIds.length };
};
