import { Suspense } from "react";

import { LogoutButton } from "@/components/auth/logout-button";
import { PortalGuard } from "@/components/auth/portal-guard";
import { OwnerDrawer } from "@/components/owner/owner-drawer";
import { NavList, OwnerNav } from "@/components/owner/owner-nav";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
  const menu = (
    <>
      <Suspense fallback={<NavList />}>
        <OwnerNav />
      </Suspense>
      <div className="mt-1 [&>div]:text-left [&_button]:w-full [&_button]:justify-start [&_button]:gap-3 [&_button]:px-3 [&_button:hover]:bg-sidebar-accent [&_button:hover]:text-white">
        <LogoutButton />
      </div>
    </>
  );

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Suspense>
        <PortalGuard role="owner" />
      </Suspense>
      <header className="flex items-center gap-3 border-b bg-card p-3 md:hidden">
        <OwnerDrawer>{menu}</OwnerDrawer>
        <p className="text-lg font-bold">KosCare</p>
      </header>
      <aside className="hidden w-60 bg-sidebar p-4 text-sidebar-foreground md:block">
        <p className="mb-4 px-3 text-lg font-bold text-white">KosCare</p>
        {menu}
      </aside>
      {/* Kartu dan isian dibuat putih di atas latar abu, sesuai design. */}
      <main className="min-w-0 flex-1 p-6 [&_.rounded-xl.border]:bg-card [&_h1]:text-3xl [&_h1]:font-bold [&_input]:bg-card [&_select]:bg-card [&_textarea]:bg-card">
        {children}
      </main>
    </div>
  );
}
