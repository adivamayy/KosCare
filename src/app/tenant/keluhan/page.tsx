import type { Metadata } from "next";

import { ComplaintList } from "@/components/tenant/complaint-list";

export const metadata: Metadata = { title: "Keluhan Saya" };

export default function ComplaintsPage() {
  return <ComplaintList />;
}
