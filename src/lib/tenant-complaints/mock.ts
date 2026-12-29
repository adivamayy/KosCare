import type {
  Complaint,
  ComplaintDetail,
  ComplaintList,
  CreateComplaintInput,
  CreatedComplaint,
  TimelineEvent,
} from "./contract";
import { ComplaintError } from "./errors";

/**
 * Pengganti backend untuk pengembangan. Data fiktif, disimpan di browser
 * supaya laporan baru tetap ada setelah halaman dimuat ulang.
 */

type StoredComplaint = Complaint & {
  timeline: TimelineEvent[];
  idempotencyKey?: string;
};

const STORAGE_KEY = "koscare-mock-complaints-v3";

const SEED: StoredComplaint[] = [
  {
    id: "mock-3",
    code: "KC-0003",
    title: "Keran kamar mandi menetes",
    description: "Keran wastafel tetap menetes walau sudah ditutup rapat.",
    tenantCategory: "PLUMBING",
    areaLabel: null,
    status: "SUBMITTED",
    createdAt: "2026-12-26T13:20:00Z",
    updatedAt: "2026-12-26T13:20:00Z",
    timeline: [
      { type: "SUBMITTED", toStatus: "SUBMITTED", createdAt: "2026-12-26T13:20:00Z" },
    ],
  },
  {
    id: "mock-2",
    code: "KC-0002",
    title: "AC kamar tidak dingin",
    description: "AC menyala tetapi tidak dingin sejak kemarin malam.",
    tenantCategory: "AC",
    areaLabel: null,
    status: "AWAITING_CONFIRMATION",
    createdAt: "2026-12-25T02:10:00Z",
    updatedAt: "2026-12-26T09:00:00Z",
    timeline: [
      { type: "SUBMITTED", toStatus: "SUBMITTED", createdAt: "2026-12-25T02:10:00Z" },
      {
        type: "TRIAGED",
        fromStatus: "SUBMITTED",
        toStatus: "TRIAGED",
        createdAt: "2026-12-25T02:12:00Z",
      },
      {
        type: "DECISION_APPROVED",
        fromStatus: "TRIAGED",
        toStatus: "IN_PROGRESS",
        createdAt: "2026-12-26T03:00:00Z",
      },
      {
        type: "WORK_SCHEDULED",
        toStatus: "IN_PROGRESS",
        publicNote: "Dijadwalkan 26-12-2026 15:00 WIB",
        createdAt: "2026-12-26T04:00:00Z",
      },
      {
        type: "WORK_IN_PROGRESS",
        toStatus: "IN_PROGRESS",
        createdAt: "2026-12-26T08:00:00Z",
      },
      {
        type: "WORK_COMPLETED",
        toStatus: "AWAITING_CONFIRMATION",
        createdAt: "2026-12-26T09:00:00Z",
      },
    ],
  },
  {
    id: "mock-1",
    code: "KC-0001",
    title: "Lampu dapur bersama mati",
    description: "Lampu di atas kompor mati sehingga dapur gelap saat malam.",
    tenantCategory: "ELECTRICAL",
    areaLabel: "Dapur lantai 2",
    status: "RESOLVED",
    createdAt: "2026-12-20T11:00:00Z",
    updatedAt: "2026-12-22T09:30:00Z",
    timeline: [
      { type: "SUBMITTED", toStatus: "SUBMITTED", createdAt: "2026-12-20T11:00:00Z" },
      { type: "TRIAGED", toStatus: "TRIAGED", createdAt: "2026-12-20T11:05:00Z" },
      { type: "DECISION_APPROVED", toStatus: "IN_PROGRESS", createdAt: "2026-12-21T02:00:00Z" },
      {
        type: "WORK_COMPLETED",
        toStatus: "AWAITING_CONFIRMATION",
        publicNote: "Lampu sudah diganti.",
        createdAt: "2026-12-22T08:00:00Z",
      },
      { type: "RESOLVED", toStatus: "RESOLVED", createdAt: "2026-12-22T09:30:00Z" },
    ],
  },
];

let memory: StoredComplaint[] | null = null;

function read(): StoredComplaint[] {
  if (memory) return memory;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    memory = saved ? (JSON.parse(saved) as StoredComplaint[]) : SEED;
  } catch {
    memory = SEED;
  }
  return memory;
}

function write(items: StoredComplaint[]) {
  memory = items;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Penyimpanan browser ditolak: data cukup bertahan di memori.
  }
}

const delay = () => new Promise((resolve) => setTimeout(resolve, 500));

export async function listComplaints(): Promise<ComplaintList> {
  await delay();
  return { items: read(), nextCursor: null };
}

export async function getComplaint(id: string): Promise<ComplaintDetail> {
  await delay();
  const found = read().find((item) => item.id === id);
  if (!found) throw new ComplaintError(404);
  return { ...found, photos: [] };
}

/** Foto tidak disimpan di mode data contoh. */
export async function uploadPhoto(photo: Blob): Promise<string> {
  await delay();
  return `mock/${photo.size}`;
}

export async function createComplaint(
  input: CreateComplaintInput,
  idempotencyKey: string,
): Promise<CreatedComplaint> {
  await delay();
  const items = read();
  const existing = items.find((i) => i.idempotencyKey === idempotencyKey);
  if (existing) return existing;

  const now = new Date().toISOString();
  const number = items.length + 1;
  const created: StoredComplaint = {
    id: `mock-${number}`,
    code: `KC-${String(number).padStart(4, "0")}`,
    title: input.title,
    description: input.description,
    tenantCategory: input.category,
    areaLabel: input.areaLabel,
    status: "SUBMITTED",
    createdAt: now,
    updatedAt: now,
    timeline: [{ type: "SUBMITTED", toStatus: "SUBMITTED", createdAt: now }],
    idempotencyKey,
  };
  write([created, ...items]);
  return created;
}

export async function confirmResolution(
  id: string,
  resolved: boolean,
  note: string | null,
) {
  await delay();
  const target = read().find((item) => item.id === id);
  if (target?.status !== "AWAITING_CONFIRMATION") throw new ComplaintError(409);

  const now = new Date().toISOString();
  const status = resolved ? "RESOLVED" : "TRIAGED";
  const event: TimelineEvent = {
    type: resolved ? "RESOLVED" : "REOPENED",
    fromStatus: "AWAITING_CONFIRMATION",
    toStatus: status,
    publicNote: note,
    createdAt: now,
  };
  write(
    read().map((item) =>
      item.id === id
        ? {
            ...item,
            status,
            updatedAt: now,
            timeline: [...item.timeline, event],
          }
        : item,
    ),
  );
}
