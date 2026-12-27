import {
  CircleCheck,
  CircleDot,
  CircleX,
  Copy,
  Eye,
  MessageCircleQuestion,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { ComplaintStatus } from "@/lib/tenant-complaints/contract";
import { STATUS_LABELS } from "@/lib/tenant-complaints/labels";

const ICONS: Record<ComplaintStatus, LucideIcon> = {
  SUBMITTED: CircleDot,
  TRIAGED: Eye,
  AWAITING_APPROVAL: Eye,
  IN_PROGRESS: Wrench,
  AWAITING_CONFIRMATION: MessageCircleQuestion,
  RESOLVED: CircleCheck,
  DUPLICATE: Copy,
  REJECTED: CircleX,
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const Icon = ICONS[status];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
      <Icon className="size-3.5" aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}
