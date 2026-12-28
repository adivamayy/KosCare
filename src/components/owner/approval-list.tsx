"use client";

import { ApprovalCard } from "@/components/owner/approval-card";
import {
  CardSkeletons,
  EmptyState,
  ErrorState,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { listApprovals } from "@/lib/owner-approvals/api";

export function ApprovalList() {
  const { data, error, isLoading, retry } = useLiveData(listApprovals);

  if (!data) {
    if (error) {
      return (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      );
    }
    return <CardSkeletons />;
  }

  if (data.length === 0) {
    return <EmptyState title="Tidak ada yang menunggu persetujuan" />;
  }

  return (
    <ul className="space-y-4">
      {data.map((approval) => (
        <ApprovalCard key={approval.id} approval={approval} onDecided={retry} />
      ))}
    </ul>
  );
}