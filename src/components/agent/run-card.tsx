"use client";

import Link from "next/link";
import { useEffect } from "react";

import { ExecutionTimeline } from "@/components/agent/execution-timeline";
import { RunStatusLine } from "@/components/agent/run-status";
import { TaskPlan } from "@/components/agent/task-plan";
import { useAgentRun } from "@/components/agent/use-agent-run";
import { Button } from "@/components/ui/button";
import { isWorking } from "@/lib/agent-center/contract";
import { withoutRawErrors } from "@/lib/agent-center/labels";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-t pt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function RunCard({
  runId,
  onSettled,
  onRepeat,
  canRepeat,
}: {
  runId: string;
  /** Dipanggil saat agent berhenti bekerja, supaya input bisa dibuka lagi. */
  onSettled: (runId: string) => void;
  onRepeat: () => void;
  canRepeat: boolean;
}) {
  const { run, error, reload } = useAgentRun(runId);
  const isSettled = run ? !isWorking(run.status) : false;

  useEffect(() => {
    // Kalau status tidak bisa dimuat, input juga jangan terkunci selamanya.
    if (isSettled || error) onSettled(runId);
  }, [isSettled, error, onSettled, runId]);

  const summary = withoutRawErrors(run?.summary);
  const needsHelp = run?.status === "NEEDS_HUMAN" || run?.status === "FAILED";

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4">
      <RunStatusLine
        status={run?.status ?? "QUEUED"}
        isAsking={Boolean(run?.question)}
      />

      {error && (
        <div role="alert" className="space-y-3 text-sm">
          <p>{error.message}</p>
          {error.status === 401 ? (
            <Button asChild variant="outline" className="h-11 px-4">
              <Link href="/login">Ke halaman login</Link>
            </Button>
          ) : (
            <Button variant="outline" className="h-11 px-4" onClick={reload}>
              Muat ulang status
            </Button>
          )}
        </div>
      )}

      {run?.question && (
        <div className="space-y-1">
          <p className="font-medium [overflow-wrap:anywhere]">{run.question}</p>
          <p className="text-sm text-muted-foreground">
            Tulis ulang instruksimu dengan lebih lengkap di bawah.
          </p>
        </div>
      )}

      {summary && (
        <p className="whitespace-pre-line [overflow-wrap:anywhere]">
          {summary}
        </p>
      )}

      {run?.status === "WAITING_APPROVAL" && run.proposalId && (
        <Button asChild className="h-11 w-full px-5 sm:w-auto">
          <Link href="/owner/approval">Tinjau di Approval</Link>
        </Button>
      )}

      {needsHelp && (
        <div className="space-y-3">
          {!summary && (
            <p>
              Agent tidak bisa menyelesaikan instruksi ini. Kamu bisa
              mengulanginya atau menangani keluhannya sendiri.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              className="h-11 px-5"
              onClick={onRepeat}
              disabled={!canRepeat}
            >
              Ulangi
            </Button>
            <Button asChild variant="outline" className="h-11 px-5">
              <Link href="/owner/keluhan">Buka daftar keluhan</Link>
            </Button>
          </div>
        </div>
      )}

      {run && run.plan.length > 0 && (
        <Section title="Rencana">
          <TaskPlan plan={run.plan} />
        </Section>
      )}
      {run && run.steps.length > 0 && (
        <Section title="Langkah yang dijalankan">
          <ExecutionTimeline steps={run.steps} />
        </Section>
      )}
    </div>
  );
}
