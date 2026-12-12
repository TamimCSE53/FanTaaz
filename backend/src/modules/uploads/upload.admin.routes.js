// src/modules/uploads/upload.admin.routes.js
import { Router } from 'express';
import { parseImageUpload } from '../../middleware/upload.js';
import { saveUploadedImage } from '../../services/storage.service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const router = Router();

router.post(
  '/',
  parseImageUpload,
  asyncHandler(async (req, res) => {
    const url = await saveUploadedImage(req.uploadedImage);
    res.status(201).json({ success: true, data: { url } });
  })
);

export default router;
