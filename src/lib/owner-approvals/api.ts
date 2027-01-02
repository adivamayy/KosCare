import { ComplaintError } from "@/lib/tenant-complaints/errors";

import { approvalListSchema, type Approval, type Decision } from "./contract";

const DECISION_ERRORS: Record<string, string> = {
  APPROVAL_EXPIRED: "Masa persetujuan sudah habis.",
  VERSION_CONFLICT: "Proposal sudah berubah. Muat ulang halaman.",
  INVALID_STATE: "Proposal ini sudah diputuskan.",
};

export async function listApprovals() {
  const response = await fetch("/api/approvals", { cache: "no-store" });
  if (!response.ok) throw new ComplaintError(response.status);

  const body = await response.json();
  const parsed = approvalListSchema.safeParse(body.data);
  if (!parsed.success) {
    console.error(parsed.error.issues);
    throw new ComplaintError(500);
  }
  return parsed.data.items;
}

export async function decideApproval(
  approval: Approval,
  decision: Decision,
  note: string,
) {
  const response = await fetch(`/api/approvals/${approval.id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      decision,
      expectedVersion: approval.proposalVersion,
      note: note || null,
    }),
  });
  if (response.ok) return;

  const body = await response.json().catch(() => null);
  throw new Error(
    DECISION_ERRORS[body?.error?.code] ??
      body?.error?.message ??
      "Keputusan gagal dikirim.",
  );
}

/**
 * Backend baru menandai EXPIRED saat ada keputusan yang masuk.
 * REJECT tanpa catatan aman: tidak bisa menyetujui atau menolak apa pun.
 */
export async function closeExpiredApproval(approval: Approval) {
  try {
    await decideApproval(approval, "REJECT", "");
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === DECISION_ERRORS.APPROVAL_EXPIRED
    ) {
      return;
    }
    throw error;
  }
}