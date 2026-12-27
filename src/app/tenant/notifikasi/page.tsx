import type { Metadata } from "next";

import { EmptyState, PageHeading } from "@/components/tenant/states";

export const metadata: Metadata = { title: "Notifikasi" };

/** Halaman sementara. Notifikasi dikerjakan setelah 27 Desember. */
export default function NotificationsPage() {
  return (
    <div className="space-y-5">
      <PageHeading title="Notifikasi" />
      <EmptyState title="Notifikasi belum tersedia">
        Untuk sekarang, lihat perkembangan laporan di Keluhan Saya.
      </EmptyState>
    </div>
  );
}
