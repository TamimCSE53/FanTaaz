// src/modules/announcements/announcement.controller.js
import { asyncHandler } from '../../utils/asyncHandler.js';
import * as announcementService from './announcement.service.js';

export const listPublic = asyncHandler(async (req, res) => {
  const announcements = await announcementService.listAnnouncements({ onlyActive: true });
  res.status(200).json({ success: true, data: { announcements } });
});

export const listAdmin = asyncHandler(async (req, res) => {
  const announcements = await announcementService.listAnnouncements({ onlyActive: false });
  res.status(200).json({ success: true, data: { announcements } });
});

export const create = asyncHandler(async (req, res) => {
  const announcement = await announcementService.createAnnouncement(req.body);
  res.status(201).json({ success: true, data: { announcement } });
});

export const update = asyncHandler(async (req, res) => {
  const announcement = await announcementService.updateAnnouncement(req.params.id, req.body);
  res.status(200).json({ success: true, data: { announcement } });
});

export const toggle = asyncHandler(async (req, res) => {
  const announcement = await announcementService.toggleAnnouncement(req.params.id);
  res.status(200).json({ success: true, data: { announcement } });
});

export const remove = asyncHandler(async (req, res) => {
  const result = await announcementService.deleteAnnouncement(req.params.id);
  res.status(200).json({ success: true, data: result });
});
