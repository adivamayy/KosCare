import {
  CircleAlert,
  CircleCheck,
  CircleQuestionMark,
  CircleX,
  Clock,
  Hourglass,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";

import type { RunStatus } from "@/lib/agent-center/contract";
import { RUN_STATUS_LABELS } from "@/lib/agent-center/labels";
import { cn } from "@/lib/utils";

const ICONS: Record<RunStatus, LucideIcon> = {
  QUEUED: Clock,
  RUNNING: LoaderCircle,
  WAITING_APPROVAL: Hourglass,
  COMPLETED: CircleCheck,
  NEEDS_HUMAN: CircleAlert,
  FAILED: CircleX,
};

export function RunStatusLine({
  status,
  isAsking,
}: {
  status: RunStatus;
  /** Agent berhenti karena butuh penjelasan, apa pun status akhirnya. */
  isAsking: boolean;
}) {
  const Icon = isAsking ? CircleQuestionMark : ICONS[status];
  return (
    <p role="status" className="flex items-center gap-2 font-medium">
      <Icon
        className={cn(
          "size-4 shrink-0",
          status === "RUNNING" && "animate-spin motion-reduce:animate-none",
        )}
        aria-hidden
      />
      {isAsking ? "Butuh penjelasan" : RUN_STATUS_LABELS[status]}
    </p>
  );
}
