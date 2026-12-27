import { Suspense } from "react";

import { OwnerDrawer } from "@/components/ui/owner/owner-drawer";
import { NavList, OwnerNav } from "@/components/ui/owner/owner-nav";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
    const menu = (
        <Suspense fallback={<NavList />}>
        <OwnerNav />
        </Suspense>
    );

    return (
        <div
        lang="id"
        className="flex flex-1 flex-col font-[family-name:var(--font-geist-sans)] md:flex-row"
        >
        <header className="flex items-center gap-3 border-b p-3 md:hidden">
            <OwnerDrawer>{menu}</OwnerDrawer>
            <p className="text-lg font-semibold">KosCare</p>
        </header>
        <aside className="hidden w-60 border-r p-4 md:block">
            <p className="mb-4 px-3 text-lg font-semibold">KosCare</p>
            {menu}
        </aside>
        <main className="flex-1 p-6">{children}</main>
        </div>
    );
}