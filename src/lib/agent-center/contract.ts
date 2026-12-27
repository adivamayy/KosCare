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

/*
 * PERLU DICOCOKKAN DENGAN ADIVA
 * Contoh respons di PRD hanya berisi status, plan (teks), steps (seq, tool,
 * status, durationMs), proposalId, dan question. Padahal PRD juga meminta
 * status tiap langkah rencana, hasil tool, dan ringkasan akhir. Karena itu
 * status di plan, `summary` di steps, dan `summary` di run bersifat opsional:
 * tampil kalau dikirim, dilewati kalau tidak ada.
 */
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
  /** Backend menulis OK atau ERROR (src/lib/agent/triage.ts). */
  status: z.string(),
  durationMs: z.number().nullish(),
  summary: z.string().nullish(),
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
