// src/modules/categories/category.routes.js
import { Router } from 'express';
import * as controller from './category.controller.js';

const router = Router();

router.get('/', controller.listPublic);
router.get('/:id', controller.getOnePublic);

export default router;
