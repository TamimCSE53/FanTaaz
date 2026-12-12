// src/modules/heroSlides/heroSlide.controller.js
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as heroSlideService from './heroSlide.service.js';

export const list = asyncHandler(async (req, res) => {
  const slides = await heroSlideService.listSlides();
  res.status(200).json({ success: true, data: { heroSlides: slides } });
});

export const create = asyncHandler(async (req, res) => {
  const slide = await heroSlideService.createSlide(req.body);
  res.status(201).json({ success: true, data: { slide } });
});

export const update = asyncHandler(async (req, res) => {
  const slide = await heroSlideService.updateSlide(req.params.id, req.body);
  res.status(200).json({ success: true, data: { slide } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await heroSlideService.deleteSlide(req.params.id);
  res.status(200).json({ success: true, data: result });
});
