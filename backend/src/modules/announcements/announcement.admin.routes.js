// src/modules/announcements/announcement.admin.routes.js
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import * as controller from './announcement.controller.js';
import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from './announcement.validation.js';

const router = Router();

router.get('/', controller.listAdmin);
router.post('/', validate({ body: createAnnouncementSchema }), controller.create);
router.patch('/:id', validate({ body: updateAnnouncementSchema }), controller.update);
router.patch('/:id/toggle', controller.toggle);
router.delete('/:id', controller.remove);

export default router;
