"use client";

import { ArrowUp, LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { RunCard } from "@/components/agent/run-card";
import { Button } from "@/components/ui/button";
import { isAgentMock, startRun } from "@/lib/agent-center";
import { INSTRUCTION_LIMIT } from "@/lib/agent-center/contract";
import { API_COMMANDS, MOCK_COMMANDS } from "@/lib/agent-center/labels";
import { SessionError } from "@/lib/session";

const SUGGESTED_COMMANDS = isAgentMock ? MOCK_COMMANDS : API_COMMANDS;

type Message = { runId: string; instruction: string };

export function AgentCenter() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastMessageRef = useRef<HTMLLIElement>(null);

  const isLocked = isSending || activeRunId !== null;

  useEffect(() => {
    if (messages.length > 0) {
      lastMessageRef.current?.scrollIntoView({ block: "start" });
    }
  }, [messages.length]);

  const handleSettled = useCallback((runId: string) => {
    setActiveRunId((current) => (current === runId ? null : current));
  }, []);

  async function send(text: string) {
    if (isLocked) return;
    const instruction = text.trim();
    if (instruction.length < INSTRUCTION_LIMIT.min) {
      setError(`Instruksi minimal ${INSTRUCTION_LIMIT.min} karakter.`);
      return;
    }

    setError(null);
    setIsSending(true);
    try {
      const { runId } = await startRun(instruction);
      setMessages((current) => [...current, { runId, instruction }]);
      setActiveRunId(runId);
      setDraft("");
    } catch (cause) {
      setDraft(instruction);
      setError(
        cause instanceof SessionError
          ? cause.message
          : "Instruksi gagal dikirim. Coba lagi.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Agent Center</h1>
        <p className="text-muted-foreground">
          Agent menyiapkan usulan. Keputusan tetap di tanganmu.
        </p>
      </header>

      {messages.length > 0 && (
        <ol className="space-y-8" aria-label="Percakapan">
          {messages.map(({ runId, instruction }, index) => (
            <li
              key={runId}
              ref={index === messages.length - 1 ? lastMessageRef : undefined}
              className="scroll-mt-4 space-y-3"
            >
              <p className="ml-auto w-fit max-w-[85%] rounded-xl bg-secondary px-4 py-3 whitespace-pre-line [overflow-wrap:anywhere]">
                <span className="sr-only">Instruksimu: </span>
                {instruction}
              </p>
              <RunCard
                runId={runId}
                onSettled={handleSettled}
                onRepeat={() => send(instruction)}
                canRepeat={!isLocked}
              />
            </li>
          ))}
        </ol>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(draft);
        }}
        className="sticky bottom-0 -mx-6 space-y-3 border-t bg-background px-6 py-4"
      >
        <div
          role="group"
          aria-label="Contoh instruksi"
          className="-mx-6 flex gap-2 overflow-x-auto px-6 py-1 sm:flex-wrap"
        >
          {SUGGESTED_COMMANDS.map((command) => (
            <Button
              key={command}
              type="button"
              variant="outline"
              className="h-10 px-3"
              disabled={isLocked}
              onClick={() => send(command)}
            >
              {command}
            </Button>
          ))}
        </div>
        {!isAgentMock && (
          <p id="instruction-hint" className="text-sm text-muted-foreground">
            Setiap instruksi menganalisis sampai 3 keluhan yang belum diproses.
          </p>
        )}
        {error && (
          <p
            id="instruction-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <div className="flex items-end gap-2">
          <label htmlFor="instruction" className="sr-only">
            Instruksi untuk agent
          </label>
          <textarea
            id="instruction"
            rows={2}
            value={draft}
            maxLength={INSTRUCTION_LIMIT.max}
            disabled={isLocked}
            placeholder={
              isLocked ? "Agent sedang bekerja..." : "Tulis instruksi untuk agent"
            }
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error
                ? "instruction-error"
                : isAgentMock
                  ? undefined
                  : "instruction-hint"
            }
            onChange={(event) => {
              setDraft(event.target.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              const isPlainEnter =
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing;
              if (isPlainEnter) {
                event.preventDefault();
                void send(draft);
              }
            }}
            className="min-w-0 flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60 aria-invalid:border-destructive"
          />
          <Button
            type="submit"
            className="size-12"
            disabled={isLocked}
            aria-label="Kirim instruksi"
          >
            {isLocked ? (
              <LoaderCircle
                className="size-5 animate-spin motion-reduce:animate-none"
                aria-hidden
              />
            ) : (
              <ArrowUp className="size-5" aria-hidden />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
