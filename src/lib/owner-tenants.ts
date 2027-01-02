import { z } from "zod";

import { ComplaintError } from "@/lib/tenant-complaints/errors";

const tenantSchema = z.object({
  id: z.string(),
  startDate: z.string(),
  profile: z.object({ fullName: z.string(), phone: z.string().nullish() }),
  room: z.object({ number: z.string() }),
});

export type Tenant = z.infer<typeof tenantSchema>;
export async function listTenants() {
  const response = await fetch("/api/tenants", { cache: "no-store" });
  if (!response.ok) throw new ComplaintError(response.status);

  const body = await response.json();
  return z.object({ items: z.array(tenantSchema) }).parse(body.data).items;
}

export async function createTenant(data: Record<string, unknown>) {
  const response = await fetch("/api/tenants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(body?.error?.message ?? "Gagal menambah penghuni.");
  }
  return z.object({ temporaryPassword: z.string() }).parse(body.data);
}

export async function updateTenant(
  id: string,
  data: { roomId: string } | { status: "ENDED"; endDate: string },
) {
  const response = await fetch(`/api/tenants/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.ok) return;

  const body = await response.json().catch(() => null);
  throw new Error(body?.error?.message ?? "Gagal mengubah data penghuni.");
}