// src/modules/cart/cart.routes.js
import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './cart.controller.js';
import { addCartItemSchema, setCartQtySchema } from './cart.validation.js';

const router = Router();

router.use(requireAuth);

router.get('/', controller.get);
router.post('/items', validate({ body: addCartItemSchema }), controller.addItem);
router.patch('/items/:productId', validate({ body: setCartQtySchema }), controller.setQty);
router.delete('/items/:productId', controller.removeItem);
router.delete('/', controller.clear);

export default router;
