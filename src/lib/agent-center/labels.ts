import type { RunStatus } from "./contract";

export const RUN_STATUS_LABELS: Record<RunStatus, string> = {
  QUEUED: "Menunggu giliran",
  RUNNING: "Sedang bekerja",
  WAITING_APPROVAL: "Menunggu persetujuanmu",
  COMPLETED: "Selesai",
  NEEDS_HUMAN: "Butuh bantuanmu",
  FAILED: "Gagal",
};

/** Nama tool dari PRD bab 12.4. */
const TOOL_LABELS: Record<string, string> = {
  get_active_complaints: "Mengambil keluhan aktif",
  get_complaint_details: "Membaca detail keluhan",
  get_room_details: "Membaca data kamar",
  get_maintenance_history: "Mengecek riwayat perbaikan",
  classify_complaint: "Mengelompokkan keluhan",
  detect_duplicate_complaints: "Mencari keluhan serupa",
  search_technicians: "Mencari penyedia jasa",
  create_maintenance_proposal: "Menyusun proposal",
  request_owner_approval: "Meminta persetujuan",
  get_agent_run_status: "Mengecek status pekerjaan",
};

export function toolLabel(tool: string) {
  return TOOL_LABELS[tool] ?? tool;
}

export function formatDuration(ms: number) {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} detik`;
}

export const SUGGESTED_COMMANDS = [
  "Analisis semua keluhan",
  "Tampilkan keluhan urgent",
  "Riwayat kamar B12",
];
