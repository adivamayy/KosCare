"use client";

import { SquarePen } from "lucide-react";
import Link from "next/link";

import { LogoutButton } from "@/components/auth/logout-button";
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
import { isMock, listComplaints } from "@/lib/tenant-complaints";
import { isClosed } from "@/lib/tenant-complaints/labels";

const loadFirstPage = () => listComplaints();

export function TenantHome() {
  const { data, error, isLoading, retry } = useLiveData(loadFirstPage);
  const active = data?.items.filter((item) => !isClosed(item.status)) ?? [];

  return (
    <div className="space-y-8">
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <PageHeading title="Beranda">
            Ada yang rusak di kamar atau area bersama?
          </PageHeading>
          {!isMock && <LogoutButton />}
        </div>
        <Button asChild className="h-14 w-full text-base">
          <Link href="/tenant/lapor">
            <SquarePen className="size-5" aria-hidden />
            Lapor Masalah
          </Link>
        </Button>
      </div>

      <section className="space-y-3" aria-labelledby="active-heading">
        <h2 id="active-heading" className="text-lg font-semibold">
          Keluhan aktif
        </h2>
        {!data && error && (
          <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
        )}
        {!data && !error && <CardSkeletons count={2} />}
        {data && error && <StaleNotice error={error} />}
        {data && active.length === 0 && (
          <EmptyState title="Belum ada keluhan aktif">
            Laporan yang kamu kirim akan muncul di sini.
          </EmptyState>
        )}
        {active.map((complaint) => (
          <ComplaintCard key={complaint.id} complaint={complaint} />
        ))}
      </section>
    </div>
  );
}
