// src/modules/orders/order.admin.routes.js
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import * as controller from './order.controller.js';
import {
  listOrdersQuerySchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
} from './order.validation.js';

const router = Router();

router.get('/', validate({ query: listOrdersQuerySchema }), controller.listAdmin);
router.patch('/:id/status', validate({ body: updateOrderStatusSchema }), controller.updateStatus);
router.patch(
  '/:id/payment',
  validate({ body: updatePaymentStatusSchema }),
  controller.updatePaymentStatus
);
router.delete('/:id', controller.remove);

export default router;
