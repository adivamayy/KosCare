"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import {
  CardSkeletons,
  EmptyState,
  ErrorState,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { listActivity } from "@/lib/owner-activity";
import { formatDateTime } from "@/lib/tenant-complaints/labels";

const ACTORS = { user: "Pengguna", agent: "AI Agent", system: "Sistem" };

const ACTIONS: Record<string, string> = {
    "complaint.create": "Keluhan dibuat",
    "complaint.triage": "Triage dikoreksi",
    "complaint.confirm": "Penyelesaian dikonfirmasi",
    "complaint.reject": "Keluhan ditolak",
    "complaint.close": "Keluhan ditutup",
    "proposal.update": "Proposal diubah",
    "approval.request": "Persetujuan diminta",
    "approval.decide": "Proposal diputuskan",
    "work_order.confirm": "Jadwal dikonfirmasi",
    "work_order.start": "Pekerjaan dimulai",
    "work_order.complete": "Pekerjaan selesai",
    "work_order.cancel": "Work order dibatalkan",
    "room.create": "Kamar ditambahkan",
    "room.update": "Kamar diubah",
};

const FILTERS = [
  { value: "", label: "Semua aktivitas" },
  { value: "complaint", label: "Keluhan" },
  { value: "approval", label: "Approval" },
  { value: "work_order", label: "Work order" },
];

function Results({ entityType }: { entityType: string }) {
  const load = useCallback(() => listActivity(entityType), [entityType]);
  const { data, error, isLoading, retry } = useLiveData(load);

  if (!data) {
    if (error) {
      return (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      );
    }
    return <CardSkeletons />;
  }

  if (data.length === 0) {
    return <EmptyState title="Belum ada aktivitas" />;
  }

  return (
    <ol className="space-y-2">
      {data.map((item) => (
        <li key={item.id} className="rounded-xl border p-4">
          <p className="font-medium">{ACTIONS[item.action] ?? item.action}</p>
          <p className="text-sm text-muted-foreground">
            {ACTORS[item.actorType]} · {formatDateTime(item.createdAt)}
            {item.result !== "OK" && ` · ${item.result}`}
          </p>
          {item.entityType === "complaint" && (
            <Link
              href={`/owner/keluhan/${item.entityId}`}
              className="text-sm underline underline-offset-4"
            >
              Lihat keluhan
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
}

export function ActivityList() {
  const [entityType, setEntityType] = useState("");

  return (
    <div className="space-y-4">
      <select
        className="h-9 rounded-lg border bg-background px-3 text-sm"
        aria-label="Jenis aktivitas"
        value={entityType}
        onChange={(event) => setEntityType(event.target.value)}
      >
        {FILTERS.map((filter) => (
          <option key={filter.value} value={filter.value}>
            {filter.label}
          </option>
        ))}
      </select>
      <Results key={entityType} entityType={entityType} />
    </div>
  );
}