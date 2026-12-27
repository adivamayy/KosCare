import type { Metadata } from "next";

import { NotificationList } from "@/components/notifications/notification-list";

export const metadata: Metadata = { title: "Notifikasi | KosCare" };

export default function OwnerNotificationsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-semibold">Notifikasi</h1>
      <NotificationList portal="owner" />
    </div>
  );
}
