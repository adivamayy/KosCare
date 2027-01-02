"use client";

import Link from "next/link";

import { CardSkeletons, ErrorState } from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { getDashboard } from "@/lib/owner-dashboard";
import {
    CATEGORY_LABELS,
    formatDateTime,
} from "@/lib/tenant-complaints/labels";

function StatCard({
    label,
    value,
    href,
}: {
    label: string;
    value: number;
    href?: string;
}) {
    const content = (
        <>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-3xl font-semibold">{value}</p>
        </>
    );

    return href ? (
        <Link href={href} className="rounded-xl border p-4 hover:bg-muted">
        {content}
        </Link>
    ) : (
        <div className="rounded-xl border p-4">{content}</div>
    );
}

function Section({
    title,
    children,
    }: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="space-y-2">
        <h2 className="font-semibold">{title}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {children}
        </div>
        </section>
    );
}

export function OwnerDashboard() {
    const { data, error, isLoading, retry } = useLiveData(getDashboard);

    if (!data) {
        if (error) {
        return (
            <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
        );
        }
        return <CardSkeletons />;
    }

    const max = Math.max(1, ...data.activity.map((item) => item.count));

    return (
    <div className="space-y-6">
        <Section title="Perlu keputusan">
            <StatCard
            label="Menunggu approval"
            value={data.pendingApprovals}
            href="/owner/approval"
            />
            <StatCard
            label="Keluhan urgent"
            value={data.urgentComplaints}
            href="/owner/keluhan"
            />
        </Section>

        <Section title="Sedang berjalan">
            <StatCard
            label="Keluhan aktif"
            value={data.activeComplaints}
            href="/owner/keluhan"
            />
            <StatCard
            label="Work order aktif"
            value={data.activeWorkOrders}
            href="/owner/work-order"
            />
        </Section>

        <Section title="Perlu ditutup">
            <StatCard
            label="Menunggu konfirmasi tenant"
            value={data.awaitingConfirmation}
            />
        </Section>

        <section className="space-y-2">
            <h2 className="font-semibold">Baru selesai</h2>
            {data.recentResolved.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada.</p>
            ) : (
            <ul className="space-y-2 text-sm">
                {data.recentResolved.map((item) => (
                <li key={item.id}>
                    <Link
                    href={`/owner/keluhan/${item.id}`}
                    className="font-medium hover:underline"
                    >
                    {item.code} · {item.title}
                    </Link>
                    <span className="text-muted-foreground">
                    {" "}
                    · Kamar {item.room?.number ?? "-"} ·{" "}
                    {formatDateTime(item.resolvedAt)}
                    </span>
                </li>
                ))}
            </ul>
            )}
        </section>

        <section className="space-y-2">
            <h2 className="font-semibold">Keluhan 30 hari terakhir</h2>
            {data.activity.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada.</p>
            )}
            <ul className="max-w-xl space-y-2 text-sm">
            {data.activity.map((item) => (
                <li key={item.category}>
                <div className="flex justify-between">
                    <span>{CATEGORY_LABELS[item.category]}</span>
                    <span>{item.count}</span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                    <div
                    className="h-2 rounded-full bg-primary"
                    style={{ width: `${(item.count / max) * 100}%` }}
                    />
                </div>
                </li>
            ))}
            </ul>
        </section>

        <Section title="Kondisi kos">
            <StatCard label="Total kamar" value={data.totalRooms} />
            {data.occupied !== null && (
            <StatCard label="Terisi" value={data.occupied} />
            )}
            {data.available !== null && (
            <StatCard label="Kosong" value={data.available} />
            )}
            <StatCard label="Total tenant" value={data.totalTenants} />
        </Section>
    </div>
  );
}