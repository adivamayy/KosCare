import { Check, X } from "lucide-react";

import type { AgentStep } from "@/lib/agent-center/contract";
import { formatDuration, toolLabel } from "@/lib/agent-center/labels";
import { cn } from "@/lib/utils";

/** Tool yang benar-benar dijalankan, sesuai urutan. */
export function ExecutionTimeline({ steps }: { steps: AgentStep[] }) {
  const ordered = [...steps].sort((a, b) => a.seq - b.seq);
  return (
    <ol>
      {ordered.map((step, index) => {
        const isOk = step.status === "OK";
        const Icon = isOk ? Check : X;
        return (
          <li key={step.seq} className="relative flex gap-3 pb-5 last:pb-0">
            {index < ordered.length - 1 && (
              <span
                aria-hidden
                className="absolute top-6 bottom-0 left-3 w-px -translate-x-1/2 bg-border"
              />
            )}
            <span
              aria-hidden
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground",
                !isOk && "bg-destructive text-white",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1 space-y-1 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-medium">{toolLabel(step.tool)}</p>
                <p className="text-muted-foreground tabular-nums">
                  {isOk ? "Berhasil" : "Gagal"}
                  {step.durationMs != null &&
                    `, ${formatDuration(step.durationMs)}`}
                </p>
              </div>
              {step.summary && (
                <p className="[overflow-wrap:anywhere]">{step.summary}</p>
              )}
              <p className="font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
                {step.tool}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
