"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { analyzeComplaint, updateTriage } from "@/lib/owner-complaints/api";
import {
  URGENCIES,
  type OwnerComplaintDetail,
  type Urgency,
} from "@/lib/owner-complaints/contract";
import {
  COMPLAINT_CATEGORIES,
  type ComplaintCategory,
} from "@/lib/tenant-complaints/contract";
import { toComplaintError } from "@/lib/tenant-complaints/errors";
import { CATEGORY_LABELS, isClosed } from "@/lib/tenant-complaints/labels";

const CONFIDENCE_LABELS = { LOW: "Rendah", MEDIUM: "Sedang", HIGH: "Tinggi" };

export function TriagePanel({
  complaint,
  onChanged,
}: {
  complaint: OwnerComplaintDetail;
  onChanged: () => void;
}) {
  const { analysis, status } = complaint;
  const result = analysis?.result;
  const isRunning =
    analysis?.status === "QUEUED" || analysis?.status === "RUNNING";
  // Analisis ulang hanya sebelum ada proses lanjutan.
  const canAnalyze = status === "SUBMITTED" || status === "TRIAGED";

  // draft null = ikut data terbaru, sampai owner mengubah pilihan.
  const [draft, setDraft] = useState<{
    category: ComplaintCategory;
    urgency: Urgency | "";
  } | null>(null);
  const form = draft ?? {
    category:
      complaint.finalCategory ?? result?.category ?? complaint.tenantCategory,
    urgency: complaint.finalUrgency ?? result?.urgency ?? "",
  };

  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<unknown>, success: string) {
    setIsBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(success);
      onChanged();
    } catch (cause) {
      setMessage(toComplaintError(cause).message);
    } finally {
      setIsBusy(false);
    }
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const { category, urgency } = form;
    if (!urgency) return;
    void run(
      () =>
        updateTriage(complaint.id, {
          finalCategory: category,
          finalUrgency: urgency,
        }),
      "Keputusan tersimpan.",
    );
  }

  return (
    <section className="space-y-4 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">Saran AI</h2>

      {isRunning ? (
        <p className="text-sm text-muted-foreground">Sedang menganalisis...</p>
      ) : result ? (
        <div className="space-y-2 text-sm break-words">
          <p>{result.summary}</p>
          <p>
            Kategori: {CATEGORY_LABELS[result.category]} · Urgensi:{" "}
            {result.urgency} · Keyakinan:{" "}
            {CONFIDENCE_LABELS[result.confidence]}
          </p>
          <p className="text-muted-foreground">Alasan: {result.reasoning}</p>
          <p>Langkah disarankan: {result.recommendedNextStep}</p>
          {result.missingInfo.length > 0 && (
            <div>
              <p className="font-medium">Info yang masih kurang:</p>
              <ul className="list-disc pl-5">
                {result.missingInfo.map((info) => (
                  <li key={info}>{info}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {analysis
            ? "Analisis tidak menghasilkan saran. Isi manual di bawah."
            : "Keluhan ini belum dianalisis."}
        </p>
      )}

      {canAnalyze && (
        <Button
          variant="outline"
          disabled={isBusy || isRunning}
          onClick={() =>
            void run(
              () => analyzeComplaint(complaint.id),
              "Analisis dimulai.",
            )
          }
        >
          Analisis ulang
        </Button>
      )}

      {!isClosed(status) && (
        <form onSubmit={save} className="space-y-3 border-t pt-4">
          <h3 className="font-medium">Keputusan kamu</h3>
          <label className="block space-y-1 text-sm">
            <span>Kategori</span>
            <select
              className="h-11 w-full rounded-lg border bg-background px-3"
              value={form.category}
              onChange={(e) =>
                setDraft({
                  ...form,
                  category: e.target.value as ComplaintCategory,
                })
              }
            >
              {COMPLAINT_CATEGORIES.map((value) => (
                <option key={value} value={value}>
                  {CATEGORY_LABELS[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span>Urgensi</span>
            <select
              required
              className="h-11 w-full rounded-lg border bg-background px-3"
              value={form.urgency}
              onChange={(e) =>
                setDraft({ ...form, urgency: e.target.value as Urgency })
              }
            >
              <option value="" disabled>
                Pilih urgensi
              </option>
              {URGENCIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={isBusy || !form.urgency}>
            {isBusy ? "Memproses..." : "Simpan keputusan"}
          </Button>
        </form>
      )}

      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </section>
  );
}