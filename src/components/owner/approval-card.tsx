"use client";

import Link from "next/link";
import { useState } from "react";

import { TechnicianSearch } from "@/components/owner/technician-search";
import { Button } from "@/components/ui/button";
import { decideApproval } from "@/lib/owner-approvals/api";
import type { Approval, Decision } from "@/lib/owner-approvals/contract";
import {
    CATEGORY_LABELS,
    formatDateTime,
} from "@/lib/tenant-complaints/labels";

const CONFIRM: Record<Decision, string> = {
    APPROVE: "Setujui proposal ini? Work order akan dibuat.",
    REJECT: "Tolak proposal ini?",
    REVISE: "Minta AI merevisi proposal ini?",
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
    const { proposal } = approval;
    const { complaint } = proposal;

    async function decide(decision: Decision) {
        const trimmed = note.trim();
        if (decision !== "APPROVE" && !trimmed) {
        setMessage("Catatan wajib diisi untuk tolak atau revisi.");
        return;
        }
        if (!window.confirm(CONFIRM[decision])) return;

        setIsSending(true);
        setMessage("");
        try {
        await decideApproval(approval, decision, trimmed);
        setMessage("Keputusan tersimpan.");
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
            <Button size="lg" disabled={disabled} onClick={() => decide("APPROVE")}>
            Setujui
            </Button>
            <Button
            size="lg"
            variant="outline"
            disabled={disabled}
            onClick={() => decide("REVISE")}
            >
            Minta revisi
            </Button>
            <Button
            size="lg"
            variant="destructive"
            disabled={disabled}
            onClick={() => decide("REJECT")}
            >
            Tolak
            </Button>
        </div>
        <p role="status" className="text-sm">
            {message}
        </p>
        </li>
    );
}