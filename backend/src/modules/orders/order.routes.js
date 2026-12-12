// src/modules/orders/order.routes.js
import { Router } from 'express';
import { requireAuth } from '../../middleware/requireAuth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './order.controller.js';
import { createOrderSchema } from './order.validation.js';

const router = Router();

router.get('/track/:orderNumber', controller.track);

router.use(requireAuth);

router.post('/', validate({ body: createOrderSchema }), controller.create);
router.get('/', controller.listMine);
router.get('/:id', controller.getMine);
router.patch('/:id/cancel', controller.cancelMine);

export default router;
