"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";

import { TriagePanel } from "@/components/owner/triage-panel";
import { ComplaintTimeline } from "@/components/tenant/complaint-timeline";
import {
  CardSkeletons,
  ErrorState,
  PageHeading,
  StaleNotice,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { getOwnerComplaint } from "@/lib/owner-complaints/api";
import { OWNER_STATUS_LABELS } from "@/lib/owner-complaints/labels";
import { CATEGORY_LABELS, formatDateTime } from "@/lib/tenant-complaints/labels";

export function OwnerComplaintDetail() {
  const { id } = useParams<{ id: string }>();
  return <DetailView key={id} id={id} />;
}

function DetailView({ id }: { id: string }) {
  const load = useCallback(() => getOwnerComplaint(id), [id]);
  const { data, error, isLoading, retry } = useLiveData(load);
  const isBlocked = error !== null && !error.canRetry;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/owner/keluhan" className="text-sm font-medium underline">
        Kembali ke daftar keluhan
      </Link>

      {!data && !error && <CardSkeletons count={2} />}
      {error && (!data || isBlocked) && (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      )}

      {data && !isBlocked && (
        <>
          {error && <StaleNotice error={error} />}

          <div className="space-y-3 break-words">
            <p className="text-sm text-muted-foreground">
              {data.code} · {OWNER_STATUS_LABELS[data.status]}
            </p>
            <PageHeading title={data.title} />
            {data.safetyFlag && (
              <p className="font-semibold text-destructive">Indikasi bahaya</p>
            )}
            <p className="whitespace-pre-line">{data.description}</p>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-y py-4 text-sm">
            <dt className="text-muted-foreground">Kamar</dt>
            <dd>{data.rooms?.number ?? "-"}</dd>
            <dt className="text-muted-foreground">Area</dt>
            <dd className="min-w-0 break-words">{data.areaLabel || "Di kamar"}</dd>
            <dt className="text-muted-foreground">Kategori dari tenant</dt>
            <dd>{CATEGORY_LABELS[data.tenantCategory]}</dd>
            <dt className="text-muted-foreground">Kategori final</dt>
            <dd>
              {data.finalCategory
                ? CATEGORY_LABELS[data.finalCategory]
                : "Belum ditentukan"}
            </dd>
            <dt className="text-muted-foreground">Urgensi final</dt>
            <dd>{data.finalUrgency ?? "Belum ditentukan"}</dd>
            <dt className="text-muted-foreground">Dilaporkan</dt>
            <dd>{formatDateTime(data.createdAt)}</dd>
          </dl>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Foto</h2>
            {data.photos.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada foto.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {data.photos.map((url, index) => (
                  <Photo key={url.split("?")[0]} url={url} number={index + 1} />
                ))}
              </div>
            )}
          </section>

          <TriagePanel complaint={data} onChanged={retry} />

          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Perkembangan laporan</h2>
            <ComplaintTimeline status={data.status} timeline={data.timeline} />
          </section>
        </>
      )}
    </div>
  );
}

function Photo({ url, number }: { url: string; number: number }) {
  // URL foto berganti setiap data diperbarui. Simpan yang pertama agar
  // gambar tidak dimuat ulang terus. Link memakai URL terbaru.
  const [src] = useState(url);

  return (
    <a href={url} target="_blank" rel="noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Foto keluhan ${number}`}
        className="aspect-square w-full rounded-xl border object-cover"
      />
    </a>
  );
}