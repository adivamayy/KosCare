import { ComplaintError } from "@/lib/tenant-complaints/errors";

import { ownerComplaintListSchema } from "./contract";

export async function listOwnerComplaints() {
  const response = await fetch("/api/complaints?limit=50", {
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