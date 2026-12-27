import { Check } from "lucide-react";

import type { ComplaintStatus, TimelineEvent } from "@/lib/tenant-complaints/contract";
import {
  formatDateTime,
  isClosed,
  STATUS_LABELS,
  STATUS_STAGES,
} from "@/lib/tenant-complaints/labels";

function eventLabel(event: TimelineEvent) {
  if (!event.toStatus) return "Pembaruan";
  if (
    event.fromStatus === "AWAITING_CONFIRMATION" &&
    event.toStatus === "TRIAGED"
  ) {
    return "Dibuka kembali";
  }
  return STATUS_LABELS[event.toStatus];
}

/** Tahap yang belum dilewati, supaya tenant tahu langkah berikutnya. */
function remainingStages(status: ComplaintStatus) {
  if (isClosed(status)) return [];
  const current = status === "AWAITING_APPROVAL" ? "TRIAGED" : status;
  return STATUS_STAGES.slice(STATUS_STAGES.indexOf(current) + 1);
}

export function ComplaintTimeline({
  status,
  timeline,
}: {
  status: ComplaintStatus;
  timeline: TimelineEvent[];
}) {
  const passed = [...timeline]
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    // TRIAGED dan AWAITING_APPROVAL sama-sama "Ditinjau": cukup tampil sekali.
    .filter(
      (event, index, all) =>
        index === 0 ||
        event.publicNote ||
        eventLabel(event) !== eventLabel(all[index - 1]),
    );
  const next = remainingStages(status);

  return (
    <ol>
      {passed.map((event, index) => (
        <li key={`${event.createdAt}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
          {(index < passed.length - 1 || next.length > 0) && (
            <span
              aria-hidden
              className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-border"
            />
          )}
          <span
            aria-hidden
            className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="size-3.5" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="font-medium">{eventLabel(event)}</p>
            {event.publicNote && (
              <p className="text-sm break-words whitespace-pre-line">
                {event.publicNote}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              {formatDateTime(event.createdAt)}
            </p>
          </div>
        </li>
      ))}
      {next.map((stage, index) => (
        <li key={stage} className="relative flex gap-4 pb-6 last:pb-0">
          {index < next.length - 1 && (
            <span
              aria-hidden
              className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-border"
            />
          )}
          <span
            aria-hidden
            className="size-6 shrink-0 rounded-full border-2 bg-background"
          />
          <p className="text-muted-foreground">
            {STATUS_LABELS[stage]}
            <span className="sr-only"> (belum)</span>
          </p>
        </li>
      ))}
    </ol>
  );
}
