import type { Metadata } from "next";

import { ComplaintForm } from "@/components/tenant/complaint-form";

export const metadata: Metadata = { title: "Lapor Masalah" };

export default function ReportPage() {
  return <ComplaintForm />;
}
