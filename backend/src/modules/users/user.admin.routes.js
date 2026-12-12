// src/modules/users/user.admin.routes.js
import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as userService from './user.service.js';

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const users = await userService.listUsers();
    res.status(200).json({ success: true, data: { users } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await userService.deleteUser(req.params.id, req.user._id);
    res.status(200).json({ success: true, data: result });
  })
);

export default router;
