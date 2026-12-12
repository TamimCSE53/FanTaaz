// src/modules/heroSlides/heroSlide.service.js
import mongoose from 'mongoose';
import { HeroSlide } from '../../models/HeroSlide.js';
import { deleteUploadedImage } from '../../services/storage.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { resolveCategory } from '../categories/category.service.js';

const resolveSlideCategory = async (categoryId) => {
  if (!categoryId) return null;
  const cat = await resolveCategory(categoryId);
  return cat._id;
};

export const listSlides = async () => {
  const slides = await HeroSlide.find().sort({ sortOrder: 1, createdAt: 1 });
  return slides.map((s) => s.toJSON());
};

export const createSlide = async (payload) => {
  const category = await resolveSlideCategory(payload.categoryId);
  const slide = await HeroSlide.create({
    eyebrow: payload.eyebrow,
    title: payload.title,
    subtitle: payload.subtitle,
    cta: payload.cta,
    category,
    image: payload.image,
    gradient: payload.gradient,
    sortOrder: payload.sortOrder,
  });
  return slide.toJSON();
};

export const updateSlide = async (id, payload) => {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Slide not found.');
  const slide = await HeroSlide.findById(id);
  if (!slide) throw ApiError.notFound('Slide not found.');

  const previousImage = slide.image;

  if (payload.categoryId !== undefined) {
    slide.category = await resolveSlideCategory(payload.categoryId);
  }
  if (payload.eyebrow !== undefined) slide.eyebrow = payload.eyebrow;
  if (payload.title !== undefined) slide.title = payload.title;
  if (payload.subtitle !== undefined) slide.subtitle = payload.subtitle;
  if (payload.cta !== undefined) slide.cta = payload.cta;
  if (payload.image !== undefined) slide.image = payload.image;
  if (payload.gradient !== undefined) slide.gradient = payload.gradient;
  if (payload.sortOrder !== undefined) slide.sortOrder = payload.sortOrder;

  await slide.save();

  if (payload.image !== undefined && previousImage && previousImage !== payload.image) {
    await deleteUploadedImage(previousImage);
  }

  return slide.toJSON();
};

export const deleteSlide = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Slide not found.');
  const slide = await HeroSlide.findByIdAndDelete(id);
  if (!slide) throw ApiError.notFound('Slide not found.');

  if (slide.image) {
    await deleteUploadedImage(slide.image);
  }

  return { deletedId: slide._id.toString() };
};
