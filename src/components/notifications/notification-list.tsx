"use client";

import Link from "next/link";
import { useState } from "react";

import {
  CardSkeletons,
  EmptyState,
  ErrorState,
  StaleNotice,
} from "@/components/tenant/states";
import { useLiveData } from "@/components/tenant/use-live-data";
import { Button } from "@/components/ui/button";
import {
  listNotifications,
  markAsRead,
  type Notification,
} from "@/lib/notifications";
import { toComplaintError } from "@/lib/tenant-complaints/errors";
import { formatDateTime } from "@/lib/tenant-complaints/labels";
import { cn } from "@/lib/utils";

type Portal = "owner" | "tenant";

function targetPath(portal: Portal, { entityType, entityId }: Notification) {
  if (portal === "tenant") {
    return `/tenant/keluhan/${encodeURIComponent(entityId)}`;
  }
  // Halaman detail keluhan owner belum ada, jadi diarahkan ke daftarnya.
  return entityType === "approval" ? "/owner/approval" : "/owner/keluhan";
}

const loadFirstPage = () => listNotifications();

export function NotificationList({ portal }: { portal: Portal }) {
  const { data, error, isLoading, retry } = useLiveData(loadFirstPage);
  // Ditandai di layar lebih dulu, tanpa menunggu pembaruan berikutnya.
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());
  const [older, setOlder] = useState<Notification[]>([]);
  const [olderCursor, setOlderCursor] = useState<string | null>();
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const firstPage = data?.items ?? [];
  const firstPageIds = new Set(firstPage.map((item) => item.id));
  const items = [
    ...firstPage,
    ...older.filter((item) => !firstPageIds.has(item.id)),
  ];
  const cursor = olderCursor === undefined ? data?.nextCursor : olderCursor;

  async function read(id: string) {
    setActionError(null);
    setReadIds((current) => new Set(current).add(id));
    try {
      await markAsRead(id);
    } catch (cause) {
      setReadIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
      setActionError(toComplaintError(cause).message);
    }
  }

  async function loadMore() {
    if (!cursor) return;
    setIsLoadingMore(true);
    setActionError(null);
    try {
      const page = await listNotifications(cursor);
      setOlder((current) => [...current, ...page.items]);
      setOlderCursor(page.nextCursor ?? null);
    } catch (cause) {
      setActionError(toComplaintError(cause).message);
    } finally {
      setIsLoadingMore(false);
    }
  }

  if (!data) {
    return error ? (
      <ErrorState error={error} onRetry={retry} isRetrying={isLoading} />
    ) : (
      <CardSkeletons />
    );
  }

  return (
    <div className="space-y-4">
      {error && <StaleNotice error={error} />}
      {actionError && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}
      {items.length === 0 && (
        <EmptyState title="Belum ada notifikasi">
          Perubahan status laporan akan muncul di sini.
        </EmptyState>
      )}
      <ul className="divide-y">
        {items.map((item) => {
          const isUnread = !item.readAt && !readIds.has(item.id);
          return (
            <li key={item.id} className="flex items-center gap-2 py-1">
              <Link
                href={targetPath(portal, item)}
                onClick={() => {
                  if (isUnread) void read(item.id);
                }}
                className="min-w-0 flex-1 space-y-1 rounded-lg px-2 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <p
                  className={cn(
                    "[overflow-wrap:anywhere]",
                    isUnread && "font-semibold",
                  )}
                >
                  {item.message}
                </p>
                <p className="text-sm text-muted-foreground">
                  {isUnread && (
                    <span className="font-medium text-foreground">Baru, </span>
                  )}
                  {formatDateTime(item.createdAt)}
                </p>
              </Link>
              {isUnread && (
                <Button
                  variant="ghost"
                  className="h-11 px-3"
                  aria-label={`Tandai dibaca: ${item.message}`}
                  onClick={() => read(item.id)}
                >
                  Tandai dibaca
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {cursor && (
        <Button
          variant="outline"
          className="h-11 w-full"
          onClick={loadMore}
          disabled={isLoadingMore}
        >
          {isLoadingMore ? "Memuat..." : "Muat notifikasi lama"}
        </Button>
      )}
    </div>
  );
}
