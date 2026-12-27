"use client";

import {
    CardSkeletons,
    EmptyState,
    ErrorState,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { listOwnerComplaints } from "@/lib/owner-complaints/api";
import { OWNER_STATUS_LABELS } from "@/lib/owner-complaints/labels";
import {
    CATEGORY_LABELS,
    formatDateTime,
} from "@/lib/tenant-complaints/labels";

export function OwnerComplaintList() {
    const { data, error, isLoading, retry } = useLiveData(listOwnerComplaints);

    if (!data) {
        if (error) {
        return (
            <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
        );
        }
        return <CardSkeletons />;
    }

    if (data.items.length === 0) {
        return <EmptyState title="Belum ada keluhan" />;
    }

    return (
        <ul className="space-y-3">
        {data.items.map((item) => (
            <li key={item.id} className="rounded-xl border p-4">
            <p className="text-xs text-muted-foreground">
                {item.code} · Kamar {item.rooms?.number ?? "-"}
                {item.areaLabel && ` · ${item.areaLabel}`}
            </p>
            <p className="font-medium">{item.title}</p>
            <p className="text-sm text-muted-foreground">
                {CATEGORY_LABELS[item.finalCategory ?? item.tenantCategory]} ·{" "}
                {OWNER_STATUS_LABELS[item.status]} · Urgensi:{" "}
                {item.finalUrgency ?? "belum dinilai"}
            </p>
            {item.safetyFlag && (
                <p className="text-sm font-semibold text-destructive">
                Indikasi bahaya
                </p>
            )}
            <p className="text-xs text-muted-foreground">
                {formatDateTime(item.createdAt)}
            </p>
            </li>
        ))}
        </ul>
    );
}