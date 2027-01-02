import { SessionError } from "@/lib/session";

import type {
  AgentRun,
  AgentStep,
  CreatedRun,
  PlanItem,
  RunHistory,
} from "./contract";

/**
 * Agent tiruan selama POST dan GET /api/agent/runs belum ada. Semua data
 * fiktif. Tulis instruksi yang mengandung kata "gagal" untuk melihat keadaan
 * gagal, atau instruksi lain di luar contoh untuk melihat pertanyaan balik.
 */

type Scenario = {
  /** Satu langkah rencana untuk tiap tool. */
  work: { title: string; step: Omit<AgentStep, "seq"> }[];
  end: Pick<AgentRun, "status" | "proposalId" | "question" | "summary">;
};

const ANALYZE: Scenario = {
  work: [
    {
      title: "Ambil keluhan yang belum selesai",
      step: {
        tool: "get_active_complaints",
        status: "OK",
        durationMs: 180,
        summary: "1 keluhan aktif: KC-0002, AC kamar tidak dingin.",
      },
    },
    {
      title: "Cek riwayat kamar",
      step: {
        tool: "get_maintenance_history",
        status: "OK",
        durationMs: 240,
        summary: "Tidak ada keluhan AC lain di kamar B12 dalam 180 hari.",
      },
    },
    {
      title: "Tentukan kategori dan urgensi",
      step: {
        tool: "classify_complaint",
        status: "OK",
        durationMs: 1320,
        summary: "Kategori AC, urgensi sedang.",
      },
    },
    {
      title: "Cari penyedia jasa",
      step: {
        tool: "search_technicians",
        status: "OK",
        durationMs: 890,
        summary: "3 kandidat ditemukan. Ketersediaannya belum dikonfirmasi.",
      },
    },
    {
      title: "Susun proposal untuk kamu tinjau",
      step: {
        tool: "create_maintenance_proposal",
        status: "OK",
        durationMs: 310,
        summary: "Proposal dibuat. Biaya belum diketahui.",
      },
    },
  ],
  end: {
    status: "WAITING_APPROVAL",
    proposalId: "mock-proposal",
    summary:
      "KC-0002 perlu pemeriksaan servis AC. Saya sudah menyiapkan proposal dan 3 kandidat penyedia. Belum ada pekerjaan yang dibuat sebelum kamu menyetujuinya.",
  },
};

const URGENT: Scenario = {
  work: [
    {
      title: "Ambil keluhan dengan urgensi tinggi",
      step: {
        tool: "get_active_complaints",
        status: "OK",
        durationMs: 160,
        summary: "Tidak ada keluhan dengan urgensi tinggi atau darurat.",
      },
    },
  ],
  end: {
    status: "COMPLETED",
    summary: "Saat ini tidak ada keluhan urgent.",
  },
};

const HISTORY: Scenario = {
  work: [
    {
      title: "Baca data kamar",
      step: {
        tool: "get_room_details",
        status: "OK",
        durationMs: 120,
        summary: "Kamar B12, terisi.",
      },
    },
    {
      title: "Ambil riwayat perbaikan",
      step: {
        tool: "get_maintenance_history",
        status: "OK",
        durationMs: 230,
        summary: "2 catatan dalam 180 hari terakhir.",
      },
    },
  ],
  end: {
    status: "COMPLETED",
    summary:
      "Kamar B12 punya 2 catatan: AC tidak dingin (masih berjalan) dan lampu mati (selesai).",
  },
};

const FAILING: Scenario = {
  work: [
    {
      title: "Ambil keluhan yang belum selesai",
      step: {
        tool: "get_active_complaints",
        status: "OK",
        durationMs: 170,
        summary: "1 keluhan aktif.",
      },
    },
    {
      title: "Cari penyedia jasa",
      step: {
        tool: "search_technicians",
        status: "ERROR",
        durationMs: 10000,
        summary: "Pencarian tidak menjawab dalam 10 detik.",
      },
    },
  ],
  end: { status: "NEEDS_HUMAN" },
};

const UNCLEAR: Scenario = {
  work: [],
  end: {
    status: "COMPLETED",
    question: "Keluhan atau kamar mana yang kamu maksud?",
  },
};

function pickScenario(instruction: string) {
  const text = instruction.toLowerCase();
  if (text.includes("gagal")) return FAILING;
  if (text.includes("urgent")) return URGENT;
  if (text.includes("riwayat")) return HISTORY;
  if (/analisis|analyze/.test(text)) return ANALYZE;
  return UNCLEAR;
}

const QUEUE_MS = 800;
const STEP_MS = 1800;
const runs = new Map<string, { scenario: Scenario; startedAt: number }>();

const delay = () => new Promise((resolve) => setTimeout(resolve, 300));

export async function startRun(instruction: string): Promise<CreatedRun> {
  await delay();
  const runId = `mock-run-${runs.size + 1}`;
  runs.set(runId, {
    scenario: pickScenario(instruction),
    startedAt: Date.now(),
  });
  return { runId, status: "QUEUED" };
}

export async function getRun(runId: string): Promise<AgentRun> {
  await delay();
  const run = runs.get(runId);
  if (!run) throw new SessionError(404, "Pekerjaan agent tidak ditemukan.");

  const { work, end } = run.scenario;
  const elapsed = Date.now() - run.startedAt - QUEUE_MS;
  if (elapsed < 0) return { status: "QUEUED", plan: [], steps: [] };

  const done = Math.min(Math.floor(elapsed / STEP_MS), work.length);
  const isFinished = done === work.length && elapsed >= STEP_MS;
  const plan = work.map(({ title, step }, index): PlanItem => {
    if (index < done) {
      return { title, status: step.status === "OK" ? "DONE" : "FAILED" };
    }
    return { title, status: index === done ? "RUNNING" : "PENDING" };
  });
  const steps = work
    .slice(0, done)
    .map(({ step }, index) => ({ seq: index + 1, ...step }));

  return isFinished
    ? { ...end, plan, steps }
    : { status: "RUNNING", plan, steps };
}

/** Mode data contoh tidak menyimpan riwayat. */
export async function listRuns(): Promise<RunHistory> {
  return { items: [] };
}
