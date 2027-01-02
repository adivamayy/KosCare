"use client";

import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/owner/confirm-dialog";
import { TechnicianSearch } from "@/components/owner/technician-search";
import { Button } from "@/components/ui/button";
import { closeExpiredApproval, decideApproval } from "@/lib/owner-approvals/api";
import type { Approval, Decision } from "@/lib/owner-approvals/contract";
import {
    CATEGORY_LABELS,
    formatDateTime,
} from "@/lib/tenant-complaints/labels";

const CONFIRM: Record<
  Decision,
  { title: string; description: string; confirmLabel: string }
> = {
  APPROVE: {
    title: "Setujui proposal ini?",
    description: "Work order akan dibuat setelah disetujui.",
    confirmLabel: "Setujui",
  },
  REJECT: {
    title: "Tolak proposal ini?",
    description: "Keluhan akan kembali ke status sudah ditinjau.",
    confirmLabel: "Tolak proposal",
  },
  REVISE: {
    title: "Minta revisi?",
    description: "AI akan menyusun proposal baru berdasarkan catatanmu.",
    confirmLabel: "Minta revisi",
  },
};

export function ApprovalCard({
    approval,
    onDecided,
}: {
    approval: Approval;
    onDecided: () => void;
}) {
    const [note, setNote] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [pending, setPending] = useState<Decision | null>(null);

    const { proposal } = approval;
    const { complaint } = proposal;

    function ask(decision: Decision) {
    if (decision !== "APPROVE" && !note.trim()) {
        setMessage("Catatan wajib diisi untuk tolak atau revisi.");
        return;
    }
    setPending(decision);
    }

    async function decide(decision: Decision) {
    setPending(null);
    setIsSending(true);
    setMessage("");
    try {
        await decideApproval(approval, decision, note.trim());
        setMessage("Keputusan tersimpan.");
        onDecided();
    } catch (error) {
        setMessage(error instanceof Error ? error.message : "Gagal.");
        setIsSending(false);
    }
    }

    async function closeExpired() {
        setIsSending(true);
        setMessage("");
        try {
            await closeExpiredApproval(approval);
            onDecided();
        } catch (error) {
            setMessage(error instanceof Error ? error.message : "Gagal.");
            setIsSending(false);
        }
    }

    const disabled = isSending || approval.expired;

    return (
        <li className="space-y-3 rounded-xl border p-4">
        <div>
            <p className="text-xs text-muted-foreground">
                {complaint.code} · Kamar {complaint.rooms?.number ?? "-"} ·{" "}
                {CATEGORY_LABELS[proposal.serviceCategory]}
            </p>
            <Link
            href={`/owner/keluhan/${complaint.id}`}
            className="font-semibold underline-offset-4 hover:underline"
            >
            {complaint.title}
            </Link>
            <p className="text-xs text-muted-foreground">
            {approval.expired
                ? "Sudah kedaluwarsa"
                : `Berlaku sampai ${formatDateTime(approval.expiresAt)}`}
            </p>
        </div>

        <p>{proposal.summary}</p>
        <ol className="list-decimal pl-5 text-sm">
            {proposal.suggestedSteps.map((step) => (
            <li key={step}>{step}</li>
            ))}
        </ol>
        {!!proposal.evidence?.length && (
            <p className="text-sm text-muted-foreground">
            Dasar: {proposal.evidence.join("; ")}
            </p>
        )}
        {!!proposal.missingInfo?.length && (
            <p className="text-sm text-muted-foreground">
            Info kurang: {proposal.missingInfo.join("; ")}
            </p>
        )}

        <TechnicianSearch complaintId={complaint.id} />
        <textarea
            className="w-full rounded-lg border bg-background p-3 text-sm"
            aria-label="Catatan keputusan"
            placeholder="Catatan (wajib untuk tolak atau revisi)"
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
        />

        <div className="flex flex-wrap gap-2">
            <Button
          size="lg"
          className="bg-[#0b6b4a] hover:bg-[#09563b]"
          disabled={disabled}
          onClick={() => ask("APPROVE")}
        >
            Setujui
            </Button>
            <Button
            size="lg"
            variant="outline"
            disabled={disabled}
            onClick={() => ask("REVISE")}
            >
            Minta revisi
            </Button>
            <Button
            size="lg"
            variant="destructive"
            disabled={disabled}
            onClick={() => ask("REJECT")}
            >
            Tolak
            </Button>
        </div>
        {approval.expired && (
            <Button size="lg" disabled={isSending} onClick={closeExpired}>
                Tutup proposal kedaluwarsa
            </Button>
        )}
        <p role="status" className="text-sm">
            {message}
        </p>

        {pending && (
            <ConfirmDialog
                open
                {...CONFIRM[pending]}
                onCancel={() => setPending(null)}
                onConfirm={() => decide(pending)}
            />
        )}
        </li>
    );
}