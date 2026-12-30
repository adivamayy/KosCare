import { z } from "zod";

export const WORK_ORDER_LABELS = {
  PENDING_CONFIRMATION: "Menunggu konfirmasi jadwal",
  SCHEDULED: "Dijadwalkan",
  IN_PROGRESS: "Dikerjakan",
  COMPLETED: "Selesai dikerjakan",
  CANCELLED: "Dibatalkan",
} as const;

/** Bentuk respons GET /api/work-orders. */
export const workOrderSchema = z.object({
  id: z.string(),
  woNumber: z.string(),
  status: z.enum([
    "PENDING_CONFIRMATION",
    "SCHEDULED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
  providerName: z.string().nullish(),
  providerContact: z.string().nullish(),
  scheduledAt: z.string().nullish(),
  completionNote: z.string().nullish(),
  actualCost: z.number().nullish(),
  complaint: z.object({ id: z.string(), code: z.string(), title: z.string() }),
  room: z.object({ number: z.string() }).nullish(),
});
export type WorkOrder = z.infer<typeof workOrderSchema>;

export const workOrderListSchema = z.object({
  items: z.array(workOrderSchema),
});