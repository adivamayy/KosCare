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
  areaLabel: z.string().trim().min(1, "Tulis nama area bersama.").nullable(),
  /** Upload foto belum dikerjakan, jadi selalu kosong. */
  attachmentPaths: z.array(z.string()),
});
export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;

export const createdComplaintSchema = z.object({
  id: z.string(),
  code: z.string(),
  status: z.enum(COMPLAINT_STATUSES),
});
export type CreatedComplaint = z.infer<typeof createdComplaintSchema>;

/*
 * PERLU DICOCOKKAN DENGAN ADIVA
 * PRD tidak menulis contoh respons untuk daftar dan detail. Nama field di
 * bawah diturunkan dari kolom tabel di PRD bab 16. Kalau respons aslinya
 * berbeda, cukup ubah tiga skema berikut dan mock.ts.
 */
export const complaintSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.enum(COMPLAINT_CATEGORIES),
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
  id: z.string(),
  fromStatus: z.enum(COMPLAINT_STATUSES).nullish(),
  toStatus: z.enum(COMPLAINT_STATUSES).nullish(),
  publicNote: z.string().nullish(),
  createdAt: z.string(),
});
export type TimelineEvent = z.infer<typeof timelineEventSchema>;

export const complaintDetailSchema = z.object({
  complaint: complaintSchema,
  timeline: z.array(timelineEventSchema),
});
export type ComplaintDetail = z.infer<typeof complaintDetailSchema>;
