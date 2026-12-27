import type {
  ComplaintCategory,
  ComplaintStatus,
  TimelineEvent,
} from "./contract";

export const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  AC: "AC",
  ELECTRICAL: "Listrik",
  PLUMBING: "Air dan pipa",
  BUILDING_FURNITURE: "Bangunan dan furnitur",
  CLEANLINESS: "Kebersihan",
  INTERNET: "Internet",
  OTHER: "Lainnya",
};

/**
 * Label status di daftar. IN_PROGRESS mencakup beberapa tahap yang hanya bisa
 * dibedakan lewat timeline, lihat eventLabel.
 */
export const STATUS_LABELS: Record<ComplaintStatus, string> = {
  SUBMITTED: "Diterima",
  TRIAGED: "Ditinjau",
  AWAITING_APPROVAL: "Ditinjau",
  IN_PROGRESS: "Sedang ditangani",
  AWAITING_CONFIRMATION: "Menunggu konfirmasi",
  RESOLVED: "Selesai",
  DUPLICATE: "Laporan ganda",
  REJECTED: "Ditolak",
};

const CONTACTING = "Menghubungi teknisi";
const SCHEDULED = "Dijadwalkan";
const WORKING = "Dikerjakan";

/** Tahap normal sebuah laporan, sesuai urutan di PRD TENANT-002. */
export const STAGE_LABELS = [
  STATUS_LABELS.SUBMITTED,
  STATUS_LABELS.TRIAGED,
  CONTACTING,
  SCHEDULED,
  WORKING,
  STATUS_LABELS.AWAITING_CONFIRMATION,
  STATUS_LABELS.RESOLVED,
];

const EVENT_LABELS: Record<string, string> = {
  DECISION_APPROVED: CONTACTING,
  WORK_SCHEDULED: SCHEDULED,
  WORK_IN_PROGRESS: WORKING,
  WORK_CANCELLED: "Ditinjau ulang",
  REOPENED: "Dibuka kembali",
};

export function eventLabel({ type, toStatus }: TimelineEvent) {
  return (
    EVENT_LABELS[type] ?? (toStatus ? STATUS_LABELS[toStatus] : "Pembaruan")
  );
}

/** Tahap yang belum dilewati setelah kejadian terakhir. */
export function remainingStages(
  status: ComplaintStatus,
  lastEvent: TimelineEvent | undefined,
) {
  if (isClosed(status)) return [];
  const reached = lastEvent ? STAGE_LABELS.indexOf(eventLabel(lastEvent)) : -1;
  // Label seperti "Dibuka kembali" bukan tahap, jadi pakai status laporannya.
  const current =
    reached >= 0
      ? reached
      : status === "IN_PROGRESS"
        ? STAGE_LABELS.indexOf(CONTACTING)
        : STAGE_LABELS.indexOf(STATUS_LABELS[status]);
  return STAGE_LABELS.slice(current + 1);
}

const CLOSED: ComplaintStatus[] = ["RESOLVED", "DUPLICATE", "REJECTED"];

export function isClosed(status: ComplaintStatus) {
  return CLOSED.includes(status);
}

const dateTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "-" : `${dateTime.format(date)} WIB`;
}
