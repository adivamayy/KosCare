import { z } from "zod";

import { isMock } from "@/lib/tenant-complaints";
import { request } from "@/lib/tenant-complaints/api";

/** Bentuk respons mengikuti src/app/api/notifications. */
const notificationSchema = z.object({
  id: z.string(),
  message: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Notification = z.infer<typeof notificationSchema>;

const notificationListSchema = z.object({
  items: z.array(notificationSchema),
  unreadCount: z.number(),
  nextCursor: z.string().nullish(),
});
export type NotificationList = z.infer<typeof notificationListSchema>;

const CHANGED_EVENT = "koscare:notifications-changed";

export async function listNotifications(
  cursor?: string,
): Promise<NotificationList> {
  // Mode data contoh tidak punya notifikasi.
  if (isMock) return { items: [], unreadCount: 0 };
  const query = new URLSearchParams({ limit: "20" });
  if (cursor) query.set("cursor", cursor);
  return request(`/api/notifications?${query}`, notificationListSchema);
}

export async function getUnreadCount() {
  if (isMock) return 0;
  const { unreadCount } = await request(
    "/api/notifications?unreadOnly=true&limit=1",
    notificationListSchema,
  );
  return unreadCount;
}

export async function markAsRead(id: string) {
  await request(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    z.unknown(),
    { method: "POST" },
  );
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Dipakai badge supaya angkanya langsung turun setelah notifikasi dibaca. */
export function onNotificationsChanged(listener: () => void) {
  window.addEventListener(CHANGED_EVENT, listener);
  return () => window.removeEventListener(CHANGED_EVENT, listener);
}

export async function markAllAsRead() {
  await request("/api/notifications/read-all", z.unknown(), { method: "POST" });
  window.dispatchEvent(new Event(CHANGED_EVENT));
}
