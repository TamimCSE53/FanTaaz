// src/models/HeroSlide.js
import mongoose from 'mongoose';

const heroSlideSchema = new mongoose.Schema(
  {
    eyebrow: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    cta: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    gradient: {
      type: String,
      trim: true,
      default: 'from-indigo-700 via-violet-700 to-fuchsia-700',
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        ret.id = ret._id.toString();
        ret.categoryId =
          ret.category && typeof ret.category === 'object' && ret.category._id
            ? ret.category._id.toString()
            : ret.category?.toString() ?? '';
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const HeroSlide = mongoose.model('HeroSlide', heroSlideSchema);
