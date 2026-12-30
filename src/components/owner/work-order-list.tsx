"use client";

import {
  CardSkeletons,
  EmptyState,
  ErrorState,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { WorkOrderCard } from "@/components/owner/work-order-card";
import { listWorkOrders } from "@/lib/owner-work-orders/api";

export function WorkOrderList() {
  const { data, error, isLoading, retry } = useLiveData(listWorkOrders);

  if (!data) {
    if (error) {
      return (
        <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
      );
    }
    return <CardSkeletons />;
  }

  if (data.length === 0) {
    return <EmptyState title="Belum ada work order" />;
  }

  return (
    <ul className="space-y-4">
      {data.map((order) => (
        <WorkOrderCard key={order.id} order={order} onChanged={retry} />
      ))}
    </ul>
  );
}