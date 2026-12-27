import { Suspense } from "react";

import { NavList, OwnerNav } from "@/components/ui/owner/owner-nav";

export default function OwnerLayout({ children }: LayoutProps<"/owner">) {
    return (
        <div
        lang="id"
        className="flex flex-1 flex-col font-[family-name:var(--font-geist-sans)] md:flex-row"
        >
        <aside className="border-b p-4 md:w-60 md:border-r md:border-b-0">
            <p className="mb-4 px-3 text-lg font-semibold">KosCare</p>
            <Suspense fallback={<NavList />}>
            <OwnerNav />
            </Suspense>
        </aside>
        <main className="flex-1 p-6">{children}</main>
        </div>
    );
}