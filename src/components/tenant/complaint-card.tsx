import Link from "next/link";

import { StatusBadge } from "@/components/tenant/status-badge";
import type { Complaint } from "@/lib/tenant-complaints/contract";
import { CATEGORY_LABELS, formatDateTime } from "@/lib/tenant-complaints/labels";

export function ComplaintCard({ complaint }: { complaint: Complaint }) {
  return (
    <Link
      href={`/tenant/keluhan/${encodeURIComponent(complaint.id)}`}
      className="block space-y-3 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted-foreground">
          {complaint.code}
        </span>
        <StatusBadge status={complaint.status} />
      </div>
      <p className="font-medium break-words">{complaint.title}</p>
      <p className="text-sm text-muted-foreground">
        {CATEGORY_LABELS[complaint.tenantCategory]}, diperbarui{" "}
        {formatDateTime(complaint.updatedAt)}
      </p>
    </Link>
  );
}
