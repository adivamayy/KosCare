import { z } from "zod";

/**
 * Bentuk data keluhan antara frontend dan backend.
 * Acuan: PRD bab 12.3 (kategori), 15.2 dan 15.4 (endpoint), 16 (kolom tabel).
 */

export const COMPLAINT_CATEGORIES = [
  "AC",
  "ELECTRICAL",
  "PLUMBING",
  "BUILDING_FURNITURE",
  "CLEANLINESS",
  "INTERNET",
  "OTHER",
] as const;

export const COMPLAINT_STATUSES = [
  "SUBMITTED",
  "TRIAGED",
  "AWAITING_APPROVAL",
  "IN_PROGRESS",
  "AWAITING_CONFIRMATION",
  "RESOLVED",
  "DUPLICATE",
  "REJECTED",
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const TITLE_LIMIT = { min: 5, max: 80 };
export const DESCRIPTION_LIMIT = { min: 10, max: 1000 };
export const AREA_LABEL_MAX = 80;
export const RESOLUTION_NOTE_MAX = 500;

/** Isi body POST /api/complaints. */
export const createComplaintSchema = z.strictObject({
  category: z.enum(COMPLAINT_CATEGORIES, { error: "Pilih kategori masalah." }),
  title: z
    .string()
    .trim()
    .min(TITLE_LIMIT.min, `Judul minimal ${TITLE_LIMIT.min} karakter.`)
    .max(TITLE_LIMIT.max, `Judul maksimal ${TITLE_LIMIT.max} karakter.`),
  description: z
    .string()
    .trim()
    .min(
      DESCRIPTION_LIMIT.min,
      `Deskripsi minimal ${DESCRIPTION_LIMIT.min} karakter.`,
    )
    .max(
      DESCRIPTION_LIMIT.max,
      `Deskripsi maksimal ${DESCRIPTION_LIMIT.max} karakter.`,
    ),
  /** null berarti masalah ada di kamar tenant. Kamarnya ditentukan server. */
  areaLabel: z
    .string()
    .trim()
    .min(1, "Tulis nama area bersama.")
    .max(AREA_LABEL_MAX, `Nama area maksimal ${AREA_LABEL_MAX} karakter.`)
    .nullable(),
  /** Path dari POST /api/uploads, setelah fotonya diunggah. */
  attachmentPaths: z.array(z.string()),
});
export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;

export const createdComplaintSchema = z.object({
  id: z.string(),
  code: z.string(),
  status: z.enum(COMPLAINT_STATUSES),
});
export type CreatedComplaint = z.infer<typeof createdComplaintSchema>;

export const uploadTargetSchema = z.object({
  path: z.string(),
  token: z.string(),
});

/** Bentuk respons mengikuti src/app/api/complaints. */
export const complaintSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  description: z.string(),
  /** Kategori pilihan tenant. Koreksi owner disimpan terpisah di finalCategory. */
  tenantCategory: z.enum(COMPLAINT_CATEGORIES),
  areaLabel: z.string().nullish(),
  status: z.enum(COMPLAINT_STATUSES),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Complaint = z.infer<typeof complaintSchema>;

export const complaintListSchema = z.object({
  items: z.array(complaintSchema),
  nextCursor: z.string().nullish(),
});
export type ComplaintList = z.infer<typeof complaintListSchema>;

export const timelineEventSchema = z.object({
  /** Misalnya WORK_SCHEDULED. Daftarnya di supabase/migrations. */
  type: z.string(),
  fromStatus: z.enum(COMPLAINT_STATUSES).nullish(),
  toStatus: z.enum(COMPLAINT_STATUSES).nullish(),
  publicNote: z.string().nullish(),
  createdAt: z.string(),
});
export type TimelineEvent = z.infer<typeof timelineEventSchema>;

export const complaintDetailSchema = complaintSchema.extend({
  timeline: z.array(timelineEventSchema),
  photos: z.array(z.string()),
});
export type ComplaintDetail = z.infer<typeof complaintDetailSchema>;
