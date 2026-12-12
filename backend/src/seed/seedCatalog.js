// src/seed/seedCatalog.js
import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../config/logger.js';
import { Announcement } from '../models/Announcement.js';
import { Category } from '../models/Category.js';
import { HeroSlide } from '../models/HeroSlide.js';
import { Product } from '../models/Product.js';
import { slugify } from '../utils/slugify.js';

const CATEGORIES = [
  'Phone',
  'Smart Watches',
  'Power Bank',
  'Headphones',
  'Speakers',
  'Accessories',
  'Smart TV & Accessories',
  'Computer Accessories',
  'Security',
  'Lifestyle',
  'Electronics & Appliances',
  'Camera',
  'Mega Deals',
];

const PRODUCTS = [
  {
    categorySlug: 'phone',
    title: 'iPhone 15 Pro 256GB Titanium',
    description: 'Titanium design, the A17 Pro chip, and a triple camera system for every situation.',
    features: [
      '6.1-inch Super Retina XDR display',
      'A17 Pro chip',
      '48MP main camera',
      'USB-C with fast data transfer',
    ],
    price: 1199,
    discount: 14,
  },
  {
    categorySlug: 'phone',
    title: 'Samsung Galaxy S24 Ultra',
    description: 'Built-in S Pen, a 200MP camera, and a bright display that works well outdoors.',
    features: ['6.8-inch Dynamic AMOLED', 'Built-in S Pen', '200MP camera', 'Titanium frame'],
    price: 999,
    discount: 0,
  },
  {
    categorySlug: 'smart-watches',
    title: 'Apple Watch Series 9 45mm',
    description: 'Health tracking, always-on display, and a brighter screen for daily use.',
    features: ['Always-on Retina display', 'Blood oxygen sensor', 'Water resistant to 50m'],
    price: 399,
    discount: 10,
  },
  {
    categorySlug: 'smart-watches',
    title: 'Samsung Galaxy Watch 7',
    description: 'Sleep coaching, body composition, and a fast-charging smartwatch for Android.',
    features: ['Sleep coaching', 'Fast charging', 'Wear OS'],
    price: 299,
    discount: 0,
  },
  {
    categorySlug: 'headphones',
    title: 'Sony WH-1000XM5 Wireless',
    description: 'Industry-leading noise cancellation and up to 30 hours of battery life.',
    features: [
      'Active noise cancellation',
      '30-hour battery',
      'Multipoint Bluetooth',
      'Quick charge',
    ],
    price: 349,
    discount: 18,
  },
  {
    categorySlug: 'headphones',
    title: 'AirPods Pro 2nd Generation',
    description: 'Adaptive audio, personalized spatial sound, and a compact charging case.',
    features: ['Active noise cancellation', 'Adaptive Audio', 'Up to 6 hours listening'],
    price: 189,
    discount: 35,
  },
  {
    categorySlug: 'camera',
    title: 'Sony Alpha A7 IV Body',
    description: 'Full-frame hybrid camera with 33MP sensor and 4K 60p video.',
    features: ['33MP full-frame sensor', '4K 60p video', '5-axis stabilization'],
    price: 2499,
    discount: 0,
  },
  {
    categorySlug: 'camera',
    title: 'GoPro HERO 13 Black',
    description: 'Rugged action camera with 5.3K video and HyperSmooth stabilization.',
    features: ['5.3K60 video', 'HyperSmooth 6.0', 'Waterproof to 10m'],
    price: 399,
    discount: 18,
  },
];

const HERO_SLIDES = [
  {
    eyebrow: 'Mega Sale',
    title: 'Up to 50% Off Smartphones',
    subtitle: 'Flagship phones with pro cameras and all-day battery. This weekend only.',
    cta: 'Shop Smartphones',
    categorySlug: 'phone',
    gradient: 'from-indigo-700 via-violet-700 to-fuchsia-700',
    sortOrder: 0,
  },
  {
    eyebrow: 'New Arrival',
    title: 'Capture Every Moment in 8K',
    subtitle: 'Mirrorless cameras with fast autofocus and stabilized pro-grade video.',
    cta: 'Explore Cameras',
    categorySlug: 'camera',
    gradient: 'from-emerald-700 via-teal-700 to-cyan-800',
    sortOrder: 1,
  },
  {
    eyebrow: 'Free Delivery',
    title: 'Free Express Delivery Over $99',
    subtitle: 'Fast shipping and easy returns on every order.',
    cta: 'Start Shopping',
    categorySlug: null,
    gradient: 'from-slate-900 via-slate-800 to-amber-700',
    sortOrder: 2,
  },
];

const ANNOUNCEMENTS = [
  'MEGA SALE: Up to 50% off smartphones this weekend only',
  'FREE express delivery on all orders over $99',
  'Use code WELCOME10 for 10% off your first order',
];

const seedCatalog = async () => {
  await connectDB();

  const categoryMap = new Map();
  for (const name of CATEGORIES) {
    const slug = slugify(name);
    const cat = await Category.findOneAndUpdate(
      { slug },
      { name, slug },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    categoryMap.set(slug, cat._id);
  }

  for (const item of PRODUCTS) {
    const slug = slugify(item.title);
    await Product.findOneAndUpdate(
      { slug },
      {
        category: categoryMap.get(item.categorySlug),
        title: item.title,
        slug,
        description: item.description,
        features: item.features,
        price: item.price,
        discount: item.discount,
        stock: 100,
        isActive: true,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  if ((await HeroSlide.countDocuments()) === 0) {
    await HeroSlide.insertMany(
      HERO_SLIDES.map((s) => ({
        eyebrow: s.eyebrow,
        title: s.title,
        subtitle: s.subtitle,
        cta: s.cta,
        category: s.categorySlug ? categoryMap.get(s.categorySlug) : null,
        gradient: s.gradient,
        sortOrder: s.sortOrder,
      }))
    );
  }

  if ((await Announcement.countDocuments()) === 0) {
    await Announcement.insertMany(ANNOUNCEMENTS.map((text) => ({ text, active: true })));
  }

  logger.info('Catalog seed completed');
  await disconnectDB();
};

seedCatalog().catch(async (err) => {
  logger.error({ err }, 'Catalog seed failed');
  await disconnectDB();
  process.exit(1);
});
