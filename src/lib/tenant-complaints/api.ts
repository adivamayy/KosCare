import { z } from "zod";

import { BUCKET } from "@/lib/complaints";

import {
  complaintDetailSchema,
  complaintListSchema,
  createdComplaintSchema,
  uploadTargetSchema,
  type CreateComplaintInput,
} from "./contract";
import { ComplaintError } from "./errors";

const TIMEOUT_MS = 15_000;
const UPLOAD_TIMEOUT_MS = 60_000;

/** Memanggil backend dan membuka bungkus { data } sesuai PRD bab 15.1. */
export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...init,
    });
  } catch {
    throw new ComplaintError(0);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    // Hanya server yang tahu alasan 403 dan 429, misalnya wajib ganti password.
    const explains = response.status === 403 || response.status === 429;
    const message: unknown = explains ? body?.error?.message : undefined;
    throw new ComplaintError(
      response.status,
      typeof message === "string" ? message : undefined,
    );
  }

  const parsed = schema.safeParse(body?.data);
  if (!parsed.success) {
    // Bentuk respons berbeda dari contract.ts. Detailnya untuk developer.
    console.error(`Respons ${path} tidak sesuai kontrak`, parsed.error.issues);
    throw new ComplaintError(500);
  }
  return parsed.data;
}

export function listComplaints(cursor?: string) {
  const query = new URLSearchParams({ limit: "50" });
  if (cursor) query.set("cursor", cursor);
  return request(`/api/complaints?${query}`, complaintListSchema);
}

export function getComplaint(id: string) {
  return request(
    `/api/complaints/${encodeURIComponent(id)}`,
    complaintDetailSchema,
  );
}

/** Meminta izin unggah ke server, lalu mengirim foto langsung ke Storage. */
export async function uploadPhoto(photo: Blob): Promise<string> {
  const { path, token } = await request("/api/uploads", uploadTargetSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mimeType: photo.type, sizeBytes: photo.size }),
  });

  // Dimuat saat dibutuhkan saja, supaya form tanpa foto tetap ringan.
  const { createClient } = await import("@supabase/supabase-js");
  const { storage } = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) =>
          fetch(input, {
            ...init,
            signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
          }),
      },
    },
  );
  const { error } = await storage
    .from(BUCKET)
    .uploadToSignedUrl(path, token, photo, { contentType: photo.type });
  if (error) {
    console.error("Foto gagal diunggah", error);
    throw new ComplaintError(0);
  }
  return path;
}

export function createComplaint(
  input: CreateComplaintInput,
  idempotencyKey: string,
) {
  return request("/api/complaints", createdComplaintSchema, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(input),
  });
}

export function confirmResolution(
  id: string,
  resolved: boolean,
  note: string | null,
) {
  return request(
    `/api/complaints/${encodeURIComponent(id)}/confirm-resolution`,
    z.unknown(),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolved, note }),
    },
  );
}
