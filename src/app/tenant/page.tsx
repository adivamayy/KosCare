import type { Metadata } from "next";

import { TenantHome } from "@/components/tenant/tenant-home";

export const metadata: Metadata = { title: "Beranda" };

export default function TenantHomePage() {
  return <TenantHome />;
}
