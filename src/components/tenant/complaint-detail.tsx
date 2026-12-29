"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback } from "react";

import { ComplaintPhotos } from "@/components/tenant/complaint-photos";
import { ComplaintTimeline } from "@/components/tenant/complaint-timeline";
import { ResolutionPanel } from "@/components/tenant/resolution-panel";
import {
  CardSkeletons,
  ErrorState,
  PageHeading,
  StaleNotice,
} from "@/components/tenant/states";
import { StatusBadge } from "@/components/tenant/status-badge";
import { useLiveData } from "@/components/tenant/use-live-data";
import { getComplaint } from "@/lib/tenant-complaints";
import { CATEGORY_LABELS, formatDateTime } from "@/lib/tenant-complaints/labels";

export function ComplaintDetail() {
  const { id } = useParams<{ id: string }>();
  // key: membuka laporan lain selalu mulai dari keadaan kosong.
  return <DetailView key={id} id={id} />;
}

function DetailView({ id }: { id: string }) {
  const load = useCallback(() => getComplaint(decodeURIComponent(id)), [id]);
  const { data, error, isLoading, retry } = useLiveData(load);
  // Akses yang sudah hilang tidak boleh tetap menampilkan data lama.
  const isBlocked = error !== null && !error.canRetry;

  return (
    <div className="space-y-6">
      <Link
        href="/tenant/keluhan"
        className="-ml-2 inline-flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Keluhan Saya
      </Link>

      {!data && !error && <CardSkeletons count={2} />}
      {error && (!data || isBlocked) && (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      )}

      {data && !isBlocked && (
        <>
          {error && <StaleNotice error={error} />}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-sm text-muted-foreground">
                {data.code}
              </span>
              <StatusBadge status={data.status} />
            </div>
            <div className="break-words">
              <PageHeading title={data.title} />
            </div>
            <p className="break-words whitespace-pre-line">
              {data.description}
            </p>
            <ComplaintPhotos urls={data.photos} />
          </div>

          {data.status === "AWAITING_CONFIRMATION" && (
            <ResolutionPanel complaintId={data.id} onProcessed={retry} />
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y py-4 text-sm">
            <dt className="text-muted-foreground">Kategori</dt>
            <dd>{CATEGORY_LABELS[data.tenantCategory]}</dd>
            <dt className="text-muted-foreground">Lokasi</dt>
            <dd className="min-w-0 break-words">
              {data.areaLabel || "Kamar saya"}
            </dd>
            <dt className="text-muted-foreground">Dilaporkan</dt>
            <dd>{formatDateTime(data.createdAt)}</dd>
            <dt className="text-muted-foreground">Diperbarui</dt>
            <dd>{formatDateTime(data.updatedAt)}</dd>
          </dl>

          <section className="space-y-4" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="text-lg font-semibold">
              Perkembangan laporan
            </h2>
            <ComplaintTimeline status={data.status} timeline={data.timeline} />
          </section>
        </>
      )}
    </div>
  );
}
