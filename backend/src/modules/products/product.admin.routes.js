// src/modules/products/product.admin.routes.js
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import * as controller from './product.controller.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  updateProductSchema,
} from './product.validation.js';

const router = Router();

router.get('/', validate({ query: listProductsQuerySchema }), controller.listAdmin);
router.post('/', validate({ body: createProductSchema }), controller.create);
router.put('/:id', validate({ body: updateProductSchema }), controller.update);
router.patch('/:id', validate({ body: updateProductSchema }), controller.update);
router.delete('/:id', controller.remove);

export default router;
