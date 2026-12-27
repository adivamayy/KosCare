"use client";

import { useState } from "react";

import { ComplaintCard } from "@/components/tenant/complaint-card";
import {
  CardSkeletons,
  EmptyState,
  ErrorState,
  PageHeading,
  StaleNotice,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { Button } from "@/components/ui/button";
import { listComplaints } from "@/lib/tenant-complaints";
import type { Complaint } from "@/lib/tenant-complaints/contract";
import { toComplaintError } from "@/lib/tenant-complaints/errors";
import { isClosed } from "@/lib/tenant-complaints/labels";
import { cn } from "@/lib/utils";

const TABS = [
  { value: "active", label: "Aktif" },
  { value: "closed", label: "Selesai" },
] as const;

const loadFirstPage = () => listComplaints();

export function ComplaintList() {
  const { data, error, isLoading, retry } = useLiveData(loadFirstPage);
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("active");
  const [older, setOlder] = useState<Complaint[]>([]);
  // undefined: halaman lanjutan belum pernah dimuat.
  const [olderCursor, setOlderCursor] = useState<string | null>();
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);

  const cursor = olderCursor === undefined ? data?.nextCursor : olderCursor;
  const firstPage = data?.items ?? [];
  const firstPageIds = new Set(firstPage.map((item) => item.id));
  const visible = [
    ...firstPage,
    ...older.filter((item) => !firstPageIds.has(item.id)),
  ].filter((item) => isClosed(item.status) === (tab === "closed"));

  async function loadMore() {
    if (!cursor) return;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const page = await listComplaints(cursor);
      setOlder((current) => [...current, ...page.items]);
      setOlderCursor(page.nextCursor ?? null);
    } catch (cause) {
      setMoreError(toComplaintError(cause).message);
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeading title="Keluhan Saya" />

      <div
        role="group"
        aria-label="Tampilkan laporan"
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "h-11 rounded-lg text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              tab === value && "bg-background shadow-sm",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {!data && error && (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      )}
      {!data && !error && <CardSkeletons />}
      {data && error && <StaleNotice error={error} />}
      {data && visible.length === 0 && !cursor && (
        <EmptyState
          title={
            tab === "active" ? "Belum ada laporan aktif" : "Belum ada laporan selesai"
          }
        />
      )}
      <div className="space-y-3">
        {visible.map((complaint) => (
          <ComplaintCard key={complaint.id} complaint={complaint} />
        ))}
      </div>
      {moreError && (
        <p role="alert" className="text-sm text-destructive">
          {moreError}
        </p>
      )}
      {cursor && (
        <Button
          variant="outline"
          className="h-11 w-full"
          onClick={loadMore}
          disabled={isLoadingMore}
        >
          {isLoadingMore ? "Memuat..." : "Muat laporan lama"}
        </Button>
      )}
    </div>
  );
}
