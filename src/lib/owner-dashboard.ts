import { z } from "zod";

import { COMPLAINT_CATEGORIES } from "@/lib/tenant-complaints/contract";
import { ComplaintError } from "@/lib/tenant-complaints/errors";

/** Bentuk respons GET /api/dashboard. */
const dashboardSchema = z.object({
    totalRooms: z.number(),
    occupied: z.number().nullable(),
    available: z.number().nullable(),
    totalTenants: z.number(),
    activeComplaints: z.number(),
    urgentComplaints: z.number(),
    awaitingConfirmation: z.number(),
    pendingApprovals: z.number(),
    activeWorkOrders: z.number(),
    recentResolved: z.array(
    z.object({
        id: z.string(),
        code: z.string(),
        title: z.string(),
        room: z.object({ number: z.string() }).nullish(),
        resolvedAt: z.string(),
        }),
    ),
    activity: z.array(
        z.object({ category: z.enum(COMPLAINT_CATEGORIES), count: z.number() }),
    ),
});

export async function getDashboard() {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    if (!response.ok) throw new ComplaintError(response.status);

    const body = await response.json();
    const parsed = dashboardSchema.safeParse(body.data);
    if (!parsed.success) {
        console.error(parsed.error.issues);
        throw new ComplaintError(500);
    }
    return parsed.data;
}