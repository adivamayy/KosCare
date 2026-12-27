import type { Metadata } from "next";

import { NotificationList } from "@/components/notifications/notification-list";
import { PageHeading } from "@/components/tenant/states";

export const metadata: Metadata = { title: "Notifikasi" };

export default function NotificationsPage() {
  return (
    <div className="space-y-5">
      <PageHeading title="Notifikasi" />
      <NotificationList portal="tenant" />
    </div>
  );
}
