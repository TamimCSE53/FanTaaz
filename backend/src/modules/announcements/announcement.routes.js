// src/modules/announcements/announcement.routes.js
import { Router } from 'express';
import * as controller from './announcement.controller.js';

const router = Router();
router.get('/', controller.listPublic);

export default router;
