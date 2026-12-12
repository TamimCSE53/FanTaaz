// src/admin/admin.routes.js
import { Router } from 'express';
import { requireAdmin } from '../middleware/requireAuth.js';
import adminAuthRoutes from '../modules/adminAuth/adminAuth.routes.js';
import announcementAdminRoutes from '../modules/announcements/announcement.admin.routes.js';
import categoryAdminRoutes from '../modules/categories/category.admin.routes.js';
import heroSlideAdminRoutes from '../modules/heroSlides/heroSlide.admin.routes.js';
import orderAdminRoutes from '../modules/orders/order.admin.routes.js';
import productAdminRoutes from '../modules/products/product.admin.routes.js';
import uploadAdminRoutes from '../modules/uploads/upload.admin.routes.js';
import userAdminRoutes from '../modules/users/user.admin.routes.js';

const router = Router();

router.use('/auth', adminAuthRoutes);

router.use(requireAdmin);
router.use('/products', productAdminRoutes);
router.use('/categories', categoryAdminRoutes);
router.use('/hero-slides', heroSlideAdminRoutes);
router.use('/announcements', announcementAdminRoutes);
router.use('/orders', orderAdminRoutes);
router.use('/users', userAdminRoutes);
router.use('/uploads', uploadAdminRoutes);

export default router;
