// src/routes/index.js
import { Router } from 'express';
import adminRoutes from '../admin/admin.routes.js';
import announcementRoutes from '../modules/announcements/announcement.routes.js';
import authRoutes from '../modules/auth/auth.routes.js';
import cartRoutes from '../modules/cart/cart.routes.js';
import categoryRoutes from '../modules/categories/category.routes.js';
import heroSlideRoutes from '../modules/heroSlides/heroSlide.routes.js';
import orderRoutes from '../modules/orders/order.routes.js';
import paymentRoutes from '../modules/payments/payment.routes.js';
import productRoutes from '../modules/products/product.routes.js';

const router = Router();

router.get('/', (req, res) => {
  res.json({ success: true, data: { name: 'Wasir Express API' } });
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/hero-slides', heroSlideRoutes);
router.use('/announcements', announcementRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

export default router;
