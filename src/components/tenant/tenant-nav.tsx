"use client";

import { Bell, ClipboardList, House, SquarePen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useUnreadCount } from "@/components/notifications/use-unread-count";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/tenant", label: "Beranda", icon: House },
  { href: "/tenant/lapor", label: "Lapor", icon: SquarePen },
  { href: "/tenant/keluhan", label: "Keluhan Saya", icon: ClipboardList },
  { href: "/tenant/notifikasi", label: "Notifikasi", icon: Bell },
];

export function NavBar({
  pathname,
  unreadCount = 0,
}: {
  pathname?: string;
  unreadCount?: number;
}) {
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
                <span className="relative">
                  <Icon className="size-5" aria-hidden />
                  {href === "/tenant/notifikasi" && unreadCount > 0 && (
                    <span className="absolute -top-1.5 left-3 min-w-4.5 rounded-full bg-destructive px-1 text-center text-[0.6875rem] leading-4.5 font-semibold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                      <span className="sr-only"> belum dibaca</span>
                    </span>
                  )}
                </span>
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
  return <NavBar pathname={usePathname()} unreadCount={useUnreadCount()} />;
}
