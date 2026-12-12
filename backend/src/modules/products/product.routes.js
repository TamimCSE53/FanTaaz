// src/modules/products/product.routes.js
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import * as controller from './product.controller.js';
import { listProductsQuerySchema } from './product.validation.js';

const router = Router();

router.get('/', validate({ query: listProductsQuerySchema }), controller.listPublic);
router.get('/:id', controller.getOnePublic);

export default router;
