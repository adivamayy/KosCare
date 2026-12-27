"use client";

import { Dialog } from "radix-ui";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { confirmResolution } from "@/lib/tenant-complaints";
import { RESOLUTION_NOTE_MAX } from "@/lib/tenant-complaints/contract";
import { toComplaintError } from "@/lib/tenant-complaints/errors";

type Choice = "resolved" | "unresolved";

export function ResolutionPanel({
  complaintId,
  onProcessed,
}: {
  complaintId: string;
  /** Memuat ulang laporan setelah statusnya berubah. */
  onProcessed: () => void;
}) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  function open(next: Choice | null) {
    if (isSending) return;
    setError(null);
    setChoice(next);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;
    const isResolved = choice === "resolved";
    const cleanNote = note.trim();
    if (!isResolved && !cleanNote) {
      setError("Ceritakan apa yang masih bermasalah.");
      return;
    }

    setError(null);
    setIsSending(true);
    try {
      await confirmResolution(complaintId, isResolved, cleanNote || null);
      setChoice(null);
      onProcessed();
    } catch (cause) {
      const failure = toComplaintError(cause);
      setError(failure.message);
      // Sudah diproses di tempat lain: tampilkan status terbarunya.
      if (failure.status === 409) onProcessed();
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section
      aria-labelledby="resolution-heading"
      className="space-y-4 rounded-xl border-2 border-primary p-4"
    >
      <div className="space-y-1">
        <h2 id="resolution-heading" className="text-lg font-semibold">
          Apakah masalahnya sudah selesai?
        </h2>
        <p className="text-sm text-muted-foreground">
          Pemilik kos mencatat perbaikannya sudah dikerjakan.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button className="h-12 text-base" onClick={() => open("resolved")}>
          Sudah selesai
        </Button>
        <Button
          variant="outline"
          className="h-12 text-base"
          onClick={() => open("unresolved")}
        >
          Masih bermasalah
        </Button>
      </div>

      <Dialog.Root
        open={choice !== null}
        onOpenChange={(isOpen) => !isOpen && open(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-20 bg-black/40" />
          <Dialog.Content
            lang="id"
            className="fixed inset-x-0 bottom-0 z-30 mx-auto max-h-dvh max-w-lg overflow-y-auto rounded-t-2xl bg-background p-5 font-[family-name:var(--font-geist-sans)] sm:bottom-auto sm:top-1/4 sm:rounded-2xl"
          >
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="space-y-1">
                <Dialog.Title className="text-lg font-semibold">
                  {choice === "resolved"
                    ? "Tutup laporan ini?"
                    : "Apa yang masih bermasalah?"}
                </Dialog.Title>
                <Dialog.Description className="text-muted-foreground">
                  {choice === "resolved"
                    ? "Laporan yang ditutup tidak bisa dibuka lagi. Kalau masalahnya muncul lagi, buat laporan baru."
                    : "Laporanmu akan ditinjau lagi oleh pemilik kos."}
                </Dialog.Description>
              </div>

              {choice === "unresolved" && (
                <div className="space-y-2">
                  <label htmlFor="resolution-note" className="block font-medium">
                    Catatan
                  </label>
                  <textarea
                    id="resolution-note"
                    rows={4}
                    value={note}
                    maxLength={RESOLUTION_NOTE_MAX}
                    disabled={isSending}
                    placeholder="Contoh: AC menyala, tetapi masih tidak dingin"
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? "resolution-error" : undefined}
                    onChange={(event) => {
                      setNote(event.target.value);
                      setError(null);
                    }}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
                  />
                </div>
              )}

              {error && (
                <p
                  id="resolution-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {error}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 text-base"
                  onClick={() => open(null)}
                  disabled={isSending}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="h-12 text-base"
                  disabled={isSending}
                >
                  {isSending
                    ? "Mengirim..."
                    : choice === "resolved"
                      ? "Tutup laporan"
                      : "Kirim catatan"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
