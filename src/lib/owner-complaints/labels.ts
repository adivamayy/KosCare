import type { ComplaintStatus } from "@/lib/tenant-complaints/contract";

export const OWNER_STATUS_LABELS: Record<ComplaintStatus, string> = {
  SUBMITTED: "Baru",
  TRIAGED: "Sudah ditinjau",
  AWAITING_APPROVAL: "Menunggu approval",
  IN_PROGRESS: "Dikerjakan",
  AWAITING_CONFIRMATION: "Menunggu konfirmasi",
  RESOLVED: "Selesai",
  DUPLICATE: "Duplikat",
  REJECTED: "Ditolak",
};