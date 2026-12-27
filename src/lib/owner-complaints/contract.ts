import { z } from "zod";

import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
} from "@/lib/tenant-complaints/contract";

export const URGENCIES = ["LOW", "MEDIUM", "HIGH", "EMERGENCY"] as const;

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