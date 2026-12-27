import type { Metadata } from "next";
import { Suspense } from "react";

import { ComplaintDetail } from "@/components/tenant/complaint-detail";
import { CardSkeletons } from "@/components/tenant/states";

export const metadata: Metadata = { title: "Detail Laporan" };

export default function ComplaintDetailPage() {
  return (
    <Suspense fallback={<CardSkeletons count={2} />}>
      <ComplaintDetail />
    </Suspense>
  );
}
