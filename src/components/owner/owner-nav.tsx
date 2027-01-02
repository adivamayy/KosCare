"use client";

import {
    Bell,
    Bot,
    CircleCheckBig,
    DoorOpen,
    History,
    LayoutDashboard,
    MessageSquareWarning,
    Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useUnreadCount } from "@/components/notifications/use-unread-count";
import { UnreadBadge } from "@/components/owner/unread-badge";
import { cn } from "@/lib/utils";

const ITEMS = [
    { href: "/owner", label: "Dashboard", icon: LayoutDashboard },
    { href: "/owner/keluhan", label: "Keluhan", icon: MessageSquareWarning },
    { href: "/owner/agent", label: "Agent Center", icon: Bot },
    { href: "/owner/approval", label: "Approval", icon: CircleCheckBig },
    { href: "/owner/work-order", label: "Work Order", icon: Wrench },
    { href: "/owner/kamar", label: "Kamar dan Tenant", icon: DoorOpen },
    { href: "/owner/aktivitas", label: "Aktivitas", icon: History },
    { href: "/owner/notifikasi", label: "Notifikasi", icon: Bell },
];

export function NavList({
  pathname,
  unreadCount = 0,
}: {
  pathname?: string;
  unreadCount?: number;
}) {
    return (
        <nav aria-label="Navigasi owner">
        <ul className="space-y-1">
            {ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive =
                href === "/owner"
                ? pathname === href
                : pathname === href || pathname?.startsWith(`${href}/`);

            return (
                <li key={href}>
                <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent",
                    isActive && "bg-sidebar-accent font-semibold text-sidebar-accent-foreground",
                    )}
                >
                    <span className="relative">
                        <Icon className="size-4" aria-hidden />
                        {href === "/owner/notifikasi" && <UnreadBadge count={unreadCount} />}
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

export function OwnerNav() {
    return <NavList pathname={usePathname()} unreadCount={useUnreadCount()} />;
}