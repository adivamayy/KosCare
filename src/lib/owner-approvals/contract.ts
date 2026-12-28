import { z } from "zod";

import { COMPLAINT_CATEGORIES } from "@/lib/tenant-complaints/contract";

/** Bentuk respons GET /api/approvals. */
export const approvalSchema = z.object({
    id: z.string(),
    proposalVersion: z.number(),
    expiresAt: z.string(),
    expired: z.boolean(),
    proposal: z.object({
        summary: z.string(),
        serviceCategory: z.enum(COMPLAINT_CATEGORIES),
        suggestedSteps: z.array(z.string()),
        evidence: z.array(z.string()).nullish(),
        missingInfo: z.array(z.string()).nullish(),
        complaint: z.object({
        id: z.string(),
        code: z.string(),
        title: z.string(),
        rooms: z.object({ number: z.string() }).nullish(),
        }),
    }),
});
export type Approval = z.infer<typeof approvalSchema>;

export const approvalListSchema = z.object({ items: z.array(approvalSchema) });

export type Decision = "APPROVE" | "REJECT" | "REVISE";