import { z } from "zod";

/** Data Agent Center. Acuan: PRD bab 12.2, 15.2, dan 15.4. */

export const INSTRUCTION_LIMIT = { min: 3, max: 500 };

export const RUN_STATUSES = [
  "QUEUED",
  "RUNNING",
  "WAITING_APPROVAL",
  "COMPLETED",
  "NEEDS_HUMAN",
  "FAILED",
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export const createdRunSchema = z.object({
  runId: z.string(),
  status: z.enum(RUN_STATUSES),
});
export type CreatedRun = z.infer<typeof createdRunSchema>;

/** API mengirim plan sebagai teks. Status per langkah tampil kalau dikirim. */
const planItemSchema = z.union([
  z.string().transform((title) => ({ title, status: undefined })),
  z.object({
    title: z.string(),
    status: z.enum(["PENDING", "RUNNING", "DONE", "FAILED"]).optional(),
  }),
]);
export type PlanItem = z.infer<typeof planItemSchema>;

const stepSchema = z.object({
  seq: z.number(),
  tool: z.string(),
  /**
   * OK atau ERROR untuk tool. Untuk instruksi tanpa keluhan tertentu, satu
   * langkah mewakili satu keluhan dan isinya RunStatus.
   */
  status: z.string(),
  durationMs: z.number().nullish(),
  summary: z.string().nullish(),
  /** Run anak yang menangani satu keluhan. */
  runId: z.string().nullish(),
});
export type AgentStep = z.infer<typeof stepSchema>;

export const agentRunSchema = z.object({
  status: z.enum(RUN_STATUSES),
  plan: z
    .array(planItemSchema)
    .nullish()
    .transform((plan) => plan ?? []),
  steps: z.array(stepSchema),
  proposalId: z.string().nullish(),
  question: z.string().nullish(),
  summary: z.string().nullish(),
});
export type AgentRun = z.infer<typeof agentRunSchema>;

export function isWorking(status: RunStatus) {
  return status === "QUEUED" || status === "RUNNING";
}

export const runHistorySchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      instruction: z.string(),
      status: z.enum(RUN_STATUSES),
      createdAt: z.string(),
    }),
  ),
  nextCursor: z.string().nullish(),
});
export type RunHistory = z.infer<typeof runHistorySchema>;
export type RunHistoryItem = RunHistory["items"][number];
