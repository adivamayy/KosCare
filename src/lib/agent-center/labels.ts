import { RUN_STATUSES, type AgentStep, type RunStatus } from "./contract";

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
  analyze_complaint: "Menganalisis keluhan",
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

type StepState = "done" | "working" | "attention" | "failed";

const STEP_STATES: Record<string, StepState> = {
  OK: "done",
  COMPLETED: "done",
  WAITING_APPROVAL: "done",
  QUEUED: "working",
  RUNNING: "working",
  NEEDS_HUMAN: "attention",
};

export function stepState(status: string): StepState {
  return STEP_STATES[status] ?? "failed";
}

function isRunStatus(status: string): status is RunStatus {
  return (RUN_STATUSES as readonly string[]).includes(status);
}

export function stepStatusLabel(status: string) {
  if (isRunStatus(status)) return RUN_STATUS_LABELS[status];
  return status === "OK" ? "Berhasil" : "Gagal";
}

/** API menyertakan daftar error validasi mentah (JSON). Owner tidak perlu melihatnya. */
export function withoutRawErrors(text: string | null | undefined) {
  return text?.replace(/Gagal: \[[\s\S]*\]/, "").trim();
}

/** API menulis "Keluhan KC-0001: RUNNING". Statusnya sudah tampil terpisah. */
export function stepSummary({ summary, status }: AgentStep) {
  if (!summary) return undefined;
  return (
    withoutRawErrors(summary.replace(new RegExp(`: ${status}$`), "")) ||
    "Hasil dari AI tidak sesuai format."
  );
}

export function formatDuration(ms: number) {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} detik`;
}

const ANALYZE_ALL = "Analisis semua keluhan";

/*
 * API saat ini memperlakukan semua instruksi sebagai "analisis keluhan yang
 * terbuka". Dua contoh lain dari PRD baru ditampilkan di mode data contoh,
 * supaya tombolnya tidak menjalankan hal yang berbeda dari tulisannya.
 */
export const API_COMMANDS = [ANALYZE_ALL];
export const MOCK_COMMANDS = [
  ANALYZE_ALL,
  "Tampilkan keluhan urgent",
  "Riwayat kamar B12",
];
