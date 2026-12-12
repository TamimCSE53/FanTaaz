// src/modules/categories/category.admin.routes.js
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import * as controller from './category.controller.js';
import { createCategorySchema, updateCategorySchema } from './category.validation.js';

const router = Router();

router.get('/', controller.listAdmin);
router.post('/', validate({ body: createCategorySchema }), controller.create);
router.patch('/:id', validate({ body: updateCategorySchema }), controller.update);
router.delete('/:id', controller.remove);

export default router;
