import { z } from "zod";

import { request } from "@/lib/tenant-complaints/api";
import type { ComplaintCategory } from "@/lib/tenant-complaints/contract";
import { ComplaintError } from "@/lib/tenant-complaints/errors";

import {
    ownerComplaintDetailSchema,
    ownerComplaintListSchema,
    type Urgency,
} from "./contract";

export async function listOwnerComplaints(query: string) {
    const response = await fetch(`/api/complaints?${query}`, {
        cache: "no-store",
    });
    if (!response.ok) throw new ComplaintError(response.status);

    const body = await response.json();
    const parsed = ownerComplaintListSchema.safeParse(body.data);
    if (!parsed.success) {
        console.error(parsed.error.issues);
        throw new ComplaintError(500);
    }
    return parsed.data;
}

export function getOwnerComplaint(id: string) {
    return request(
        `/api/complaints/${encodeURIComponent(id)}`,
        ownerComplaintDetailSchema,
    );
}

export function updateTriage(
    id: string,
    input: { finalCategory: ComplaintCategory; finalUrgency: Urgency },
) {
    return request(
        `/api/complaints/${encodeURIComponent(id)}/triage`,
        z.object({ id: z.string() }),
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
        },
    );
}

export function analyzeComplaint(id: string) {
    return request(
        `/api/complaints/${encodeURIComponent(id)}/analyze`,
        z.object({ runId: z.string() }),
        { method: "POST" },
    );
}