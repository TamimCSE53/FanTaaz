// src/modules/heroSlides/heroSlide.routes.js
import { Router } from 'express';
import * as controller from './heroSlide.controller.js';

const router = Router();
router.get('/', controller.list);

export default router;
