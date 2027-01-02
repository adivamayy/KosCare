import { z } from "zod";

import { ComplaintError } from "@/lib/tenant-complaints/errors";

/** Bentuk respons GET /api/audit-logs. */
const activitySchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      actorType: z.enum(["user", "agent", "system"]),
      action: z.string(),
      entityType: z.string(),
      entityId: z.string(),
      result: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export async function listActivity(entityType: string) {
  const params = new URLSearchParams({ limit: "50" });
  if (entityType) params.set("entityType", entityType);

  const response = await fetch(`/api/audit-logs?${params}`, {
    cache: "no-store",
  });
  if (!response.ok) throw new ComplaintError(response.status);

  const body = await response.json();
  const parsed = activitySchema.safeParse(body.data);
  if (!parsed.success) {
    console.error(parsed.error.issues);
    throw new ComplaintError(500);
  }
  return parsed.data.items;
}