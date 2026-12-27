"use client";

import { Check, LoaderCircle, TriangleAlert, X } from "lucide-react";
import Link from "next/link";

import { useAgentRun } from "@/components/agent/use-agent-run";
import type { AgentStep } from "@/lib/agent-center/contract";
import {
  formatDuration,
  stepState,
  stepStatusLabel,
  stepSummary,
  toolLabel,
  withoutRawErrors,
} from "@/lib/agent-center/labels";
import { cn } from "@/lib/utils";

const ICONS = {
  done: Check,
  working: LoaderCircle,
  attention: TriangleAlert,
  failed: X,
};

/** Tool yang dijalankan untuk satu keluhan dalam instruksi gabungan. */
function ComplaintRun({ runId }: { runId: string }) {
  const { run, error } = useAgentRun(runId);
  if (!run) {
    return (
      <p className="text-muted-foreground">
        {error ? "Rincian langkah tidak bisa dimuat." : "Memuat rincian..."}
      </p>
    );
  }
  const summary = withoutRawErrors(run.summary);
  return (
    <div className="space-y-4 pt-1">
      {summary && (
        <p className="[overflow-wrap:anywhere]">{summary}</p>
      )}
      {run.status === "WAITING_APPROVAL" && (
        <Link
          href="/owner/approval"
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          Tinjau di Approval
        </Link>
      )}
      {run.steps.length > 0 && <ExecutionTimeline steps={run.steps} />}
    </div>
  );
}

/** Langkah yang benar-benar dijalankan, sesuai urutan. */
export function ExecutionTimeline({ steps }: { steps: AgentStep[] }) {
  const ordered = [...steps].sort((a, b) => a.seq - b.seq);
  return (
    <ol>
      {ordered.map((step, index) => {
        const state = stepState(step.status);
        const Icon = ICONS[state];
        const summary = stepSummary(step);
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
                (state === "working" || state === "attention") &&
                  "bg-secondary text-secondary-foreground",
                state === "failed" && "bg-destructive text-white",
              )}
            >
              <Icon
                className={cn(
                  "size-3.5",
                  state === "working" &&
                    "animate-spin motion-reduce:animate-none",
                )}
              />
            </span>
            <div className="min-w-0 flex-1 space-y-1 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-medium">{toolLabel(step.tool)}</p>
                <p className="text-muted-foreground tabular-nums">
                  {stepStatusLabel(step.status)}
                  {step.durationMs != null &&
                    `, ${formatDuration(step.durationMs)}`}
                </p>
              </div>
              {summary && (
                <p className="[overflow-wrap:anywhere]">{summary}</p>
              )}
              {step.runId ? (
                <ComplaintRun runId={step.runId} />
              ) : (
                <p className="font-mono text-xs text-muted-foreground [overflow-wrap:anywhere]">
                  {step.tool}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
