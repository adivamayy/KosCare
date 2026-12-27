import { z } from "zod";

import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  timelineEventSchema,
} from "@/lib/tenant-complaints/contract";

export const URGENCIES = ["LOW", "MEDIUM", "HIGH", "EMERGENCY"] as const;
export type Urgency = (typeof URGENCIES)[number];

/** Bentuk satu keluhan dari GET /api/complaints. */
export const ownerComplaintSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  areaLabel: z.string().nullish(),
  tenantCategory: z.enum(COMPLAINT_CATEGORIES),
  finalCategory: z.enum(COMPLAINT_CATEGORIES).nullish(),
  finalUrgency: z.enum(URGENCIES).nullish(),
  safetyFlag: z.boolean(),
  status: z.enum(COMPLAINT_STATUSES),
  createdAt: z.string(),
  rooms: z.object({ number: z.string() }).nullish(),
});
export type OwnerComplaint = z.infer<typeof ownerComplaintSchema>;

export const ownerComplaintListSchema = z.object({
  items: z.array(ownerComplaintSchema),
  nextCursor: z.string().nullish(),
});

/** Hasil triage AI, sama dengan triageSchema di src/lib/agent/triage.ts. */
const triageResultSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  urgency: z.enum(URGENCIES),
  summary: z.string(),
  reasoning: z.string(),
  confidence: z.enum(["LOW", "MEDIUM", "HIGH"]),
  missingInfo: z.array(z.string()),
  needsExternalProvider: z.boolean(),
  recommendedNextStep: z.string(),
});

/** Bentuk respons GET /api/complaints/{id} untuk owner. */
export const ownerComplaintDetailSchema = ownerComplaintSchema.extend({
  description: z.string(),
  photos: z.array(z.string()),
  timeline: z.array(timelineEventSchema),
  /** null kalau keluhan belum pernah dianalisis. */
  analysis: z
    .object({
      status: z.string(),
      /** Hasil yang belum ada atau bentuknya beda dianggap kosong. */
      result: triageResultSchema.nullable().catch(null),
      errorCode: z.string().nullish(),
    })
    .nullable(),
});
export type OwnerComplaintDetail = z.infer<typeof ownerComplaintDetailSchema>;