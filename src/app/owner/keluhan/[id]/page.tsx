import type { Metadata } from "next";
import { Suspense } from "react";

import { OwnerComplaintDetail } from "@/components/owner/complaint-detail";
import { CardSkeletons } from "@/components/tenant/states";

export const metadata: Metadata = { title: "Detail Keluhan | KosCare" };

export default function OwnerComplaintDetailPage() {
  return (
    <Suspense fallback={<CardSkeletons count={2} />}>
      <OwnerComplaintDetail />
    </Suspense>
  );
}