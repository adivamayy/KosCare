import type { ComplaintCategory, ComplaintStatus } from "./contract";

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
 * PRD memecah IN_PROGRESS menjadi "Menghubungi teknisi", "Dijadwalkan", dan
 * "Dikerjakan", tetapi belum menjelaskan cara tenant membedakannya. Sampai ada
 * keputusan tim, ketiganya ditampilkan sebagai "Sedang ditangani".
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

/** Tahap normal yang dilewati sebuah laporan, sesuai urutan. */
export const STATUS_STAGES: ComplaintStatus[] = [
  "SUBMITTED",
  "TRIAGED",
  "IN_PROGRESS",
  "AWAITING_CONFIRMATION",
  "RESOLVED",
];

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
