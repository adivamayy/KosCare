import { request } from "@/lib/tenant-complaints/api";
import { ComplaintError } from "@/lib/tenant-complaints/errors";

import {
    ownerComplaintDetailSchema,
    ownerComplaintListSchema,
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