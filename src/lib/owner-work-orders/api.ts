import { ComplaintError } from "@/lib/tenant-complaints/errors";

import { workOrderListSchema } from "./contract";

export async function listWorkOrders() {
  const response = await fetch("/api/work-orders", { cache: "no-store" });
  if (!response.ok) throw new ComplaintError(response.status);

  const body = await response.json();
  const parsed = workOrderListSchema.safeParse(body.data);
  if (!parsed.success) {
    console.error(parsed.error.issues);
    throw new ComplaintError(500);
  }
  return parsed.data.items;
}

export async function runWorkOrderAction(
  id: string,
  action: "confirm" | "start" | "complete" | "cancel",
  data: Record<string, unknown>,
) {
  const response = await fetch(`/api/work-orders/${id}/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.ok) return;

  throw new Error(
    response.status === 409
      ? "Status work order sudah berubah. Muat ulang halaman."
      : "Gagal menyimpan. Periksa isian lalu coba lagi.",
  );
}