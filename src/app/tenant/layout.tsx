import type { Metadata } from "next";
import { Suspense } from "react";

import { PortalGuard } from "@/components/auth/portal-guard";
import { NavBar, TenantNav } from "@/components/tenant/tenant-nav";
import { isMock } from "@/lib/tenant-complaints";

export const metadata: Metadata = {
  title: { template: "%s | KosCare", default: "KosCare" },
  description: "Lapor dan pantau perbaikan fasilitas kos.",
};

export default function TenantLayout({ children }: LayoutProps<"/tenant">) {
  return (
    <div
      lang="id"
      className="flex flex-1 flex-col font-[family-name:var(--font-geist-sans)]"
    >
      {isMock ? (
        <p className="bg-muted px-4 py-2 text-center text-xs">
          Mode data contoh. Laporan tidak dikirim ke server.
        </p>
      ) : (
        <Suspense>
          <PortalGuard role="tenant" />
        </Suspense>
      )}
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-6 pb-28">
        {children}
      </main>
      <Suspense fallback={<NavBar />}>
        <TenantNav />
      </Suspense>
    </div>
  );
}
