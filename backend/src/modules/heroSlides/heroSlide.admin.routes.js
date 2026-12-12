// src/modules/heroSlides/heroSlide.admin.routes.js
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import * as controller from './heroSlide.controller.js';
import { createHeroSlideSchema, updateHeroSlideSchema } from './heroSlide.validation.js';

const router = Router();

router.get('/', controller.list);
router.post('/', validate({ body: createHeroSlideSchema }), controller.create);
router.patch('/:id', validate({ body: updateHeroSlideSchema }), controller.update);
router.delete('/:id', controller.remove);

export default router;
