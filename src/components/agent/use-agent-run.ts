"use client";

import { useCallback, useEffect, useState } from "react";

import { getRun } from "@/lib/agent-center";
import { isWorking, type AgentRun } from "@/lib/agent-center/contract";
import { SessionError } from "@/lib/session";

/** PRD A-03: 2 detik selama agent bekerja. Setelah itu cukup sesekali. */
const WORKING_MS = 2_000;
const WAITING_MS = 10_000;

/** Mengikuti satu run sampai selesai. */
export function useAgentRun(runId: string) {
  const [run, setRun] = useState<AgentRun | null>(null);
  const [error, setError] = useState<SessionError | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      let next: number | null = WORKING_MS;
      try {
        const latest = await getRun(runId);
        if (!isCurrent) return;
        setRun(latest);
        setError(null);
        if (latest.status === "WAITING_APPROVAL") next = WAITING_MS;
        else if (!isWorking(latest.status)) next = null;
      } catch (cause) {
        if (!isCurrent) return;
        const failure =
          cause instanceof SessionError
            ? cause
            : new SessionError(0, "Status agent tidak bisa dimuat.");
        setError(failure);
        // Sesi habis, akses ditolak, atau run tidak ada: mengulang percuma.
        next = [401, 403, 404].includes(failure.status) ? null : WAITING_MS;
      }
      if (next !== null) timer = setTimeout(poll, next);
    }

    void poll();
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [runId, attempt]);

  const reload = useCallback(() => setAttempt((current) => current + 1), []);

  return { run, error, reload };
}
