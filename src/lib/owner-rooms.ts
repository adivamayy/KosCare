import { z } from "zod";

import { ComplaintError } from "@/lib/tenant-complaints/errors";

const roomSchema = z.object({
  id: z.string(),
  number: z.string(),
  occupancyStatus: z.enum(["OCCUPIED", "AVAILABLE"]).nullable(),
});
export type Room = z.infer<typeof roomSchema>;

export async function listRooms() {
  const response = await fetch("/api/rooms", { cache: "no-store" });
  if (!response.ok) throw new ComplaintError(response.status);

  const body = await response.json();
  return z.object({ items: z.array(roomSchema) }).parse(body.data).items;
}

export async function saveRoom(
  data: { number?: string; occupancyStatus?: string | null },
  id?: string,
) {
  const response = await fetch(id ? `/api/rooms/${id}` : "/api/rooms", {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (response.ok) return;

  const body = await response.json().catch(() => null);
  throw new Error(body?.error?.message ?? "Gagal menyimpan kamar.");
}