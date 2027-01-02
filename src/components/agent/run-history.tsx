"use client";

import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { RunCard } from "@/components/agent/run-card";
import { Button } from "@/components/ui/button";
import { listRuns } from "@/lib/agent-center";
import type { RunHistoryItem } from "@/lib/agent-center/contract";
import { RUN_STATUS_LABELS } from "@/lib/agent-center/labels";
import { formatDateTime } from "@/lib/tenant-complaints/labels";

const ignoreSettled = () => {};

function HistoryItem({
  item,
  canRepeat,
  onRepeat,
}: {
  item: RunHistoryItem;
  canRepeat: boolean;
  onRepeat: (instruction: string) => void;
}) {
  // Rincian baru diambil saat dibuka, supaya daftar tetap ringan.
  const [isOpen, setIsOpen] = useState(false);
  return (
    <li>
      <details onToggle={(event) => setIsOpen(event.currentTarget.open)}>
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg px-2 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1 space-y-1">
            <span className="block font-medium [overflow-wrap:anywhere]">
              {item.instruction}
            </span>
            <span className="block text-sm text-muted-foreground">
              {/* Setelah dibuka, status terbaru tampil di rinciannya. */}
              {!isOpen && `${RUN_STATUS_LABELS[item.status]}, `}
              {formatDateTime(item.createdAt)}
            </span>
          </span>
          <ChevronDown
            className={`size-4 shrink-0 ${isOpen ? "rotate-180" : ""}`}
            aria-hidden
          />
        </summary>
        {isOpen && (
          <div className="pt-2 pb-4">
            <RunCard
              runId={item.id}
              onSettled={ignoreSettled}
              onRepeat={() => onRepeat(item.instruction)}
              canRepeat={canRepeat}
            />
          </div>
        )}
      </details>
    </li>
  );
}

export function RunHistory({
  hiddenIds,
  canRepeat,
  onRepeat,
}: {
  /** Run yang sudah tampil di percakapan saat ini. */
  hiddenIds: string[];
  canRepeat: boolean;
  onRepeat: (instruction: string) => void;
}) {
  const [items, setItems] = useState<RunHistoryItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(async (from?: string) => {
    try {
      const page = await listRuns(from);
      setItems((current) => (from ? [...current, ...page.items] : page.items));
      setCursor(page.nextCursor ?? null);
      setHasFailed(false);
    } catch {
      setHasFailed(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  function loadAgain(from?: string) {
    setIsLoading(true);
    void load(from);
  }

  const visible = items.filter((item) => !hiddenIds.includes(item.id));
  if (visible.length === 0 && !cursor && !hasFailed) return null;

  return (
    <section aria-labelledby="history-heading" className="space-y-2">
      <h2 id="history-heading" className="text-lg font-semibold">
        Riwayat instruksi
      </h2>
      <ul className="divide-y">
        {visible.map((item) => (
          <HistoryItem
            key={item.id}
            item={item}
            canRepeat={canRepeat}
            onRepeat={onRepeat}
          />
        ))}
      </ul>
      {hasFailed && (
        <p role="alert" className="text-sm">
          Riwayat tidak bisa dimuat.
        </p>
      )}
      {(cursor || hasFailed) && (
        <Button
          variant="outline"
          className="h-11 px-4"
          onClick={() => loadAgain(cursor ?? undefined)}
          disabled={isLoading}
        >
          {isLoading ? "Memuat..." : hasFailed ? "Coba lagi" : "Muat yang lama"}
        </Button>
      )}
    </section>
  );
}
