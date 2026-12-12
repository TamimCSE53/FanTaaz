// src/modules/announcements/announcement.service.js
import mongoose from 'mongoose';
import { Announcement } from '../../models/Announcement.js';
import { ApiError } from '../../utils/ApiError.js';

export const listAnnouncements = async ({ onlyActive = false } = {}) => {
  const query = onlyActive ? { active: true } : {};
  const list = await Announcement.find(query).sort({ createdAt: 1 });
  return list.map((a) => a.toJSON());
};

export const createAnnouncement = async ({ text, active }) => {
  const doc = await Announcement.create({ text, active });
  return doc.toJSON();
};

export const updateAnnouncement = async (id, payload) => {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Announcement not found.');
  const doc = await Announcement.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!doc) throw ApiError.notFound('Announcement not found.');
  return doc.toJSON();
};

export const toggleAnnouncement = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Announcement not found.');
  const doc = await Announcement.findById(id);
  if (!doc) throw ApiError.notFound('Announcement not found.');
  doc.active = !doc.active;
  await doc.save();
  return doc.toJSON();
};

export const deleteAnnouncement = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('Announcement not found.');
  const doc = await Announcement.findByIdAndDelete(id);
  if (!doc) throw ApiError.notFound('Announcement not found.');
  return { deletedId: doc._id.toString() };
};
