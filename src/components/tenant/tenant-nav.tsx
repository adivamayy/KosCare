"use client";

import { Bell, ClipboardList, House, SquarePen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/tenant", label: "Beranda", icon: House },
  { href: "/tenant/lapor", label: "Lapor", icon: SquarePen },
  { href: "/tenant/keluhan", label: "Keluhan Saya", icon: ClipboardList },
  { href: "/tenant/notifikasi", label: "Notifikasi", icon: Bell },
];

export function NavBar({ pathname }: { pathname?: string }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/tenant"
              ? pathname === href
              : pathname === href || pathname?.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 border-t-2 border-transparent text-xs whitespace-nowrap text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  isActive && "border-primary font-semibold text-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function TenantNav() {
  return <NavBar pathname={usePathname()} />;
}
