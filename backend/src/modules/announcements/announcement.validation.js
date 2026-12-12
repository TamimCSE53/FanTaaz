// src/modules/announcements/announcement.validation.js
import { z } from 'zod';

export const createAnnouncementSchema = z.object({
  text: z.string().trim().min(1, 'Announcement text is required.').max(240),
  active: z.boolean().optional().default(true),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();
