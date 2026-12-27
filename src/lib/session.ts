import { z } from "zod";

/** Panggilan browser ke API akun: login, profil, ganti password, logout. */

const roleSchema = z.enum(["owner", "tenant"]);
type Role = z.infer<typeof roleSchema>;

const sessionSchema = z.object({
  role: roleSchema,
  mustChangePassword: z.boolean(),
});
export type Session = z.infer<typeof sessionSchema>;

export const CHANGE_PASSWORD_PATH = "/ganti-password";
const HOME_PATHS: Record<Role, string> = { owner: "/owner", tenant: "/tenant" };

/** Halaman yang harus dibuka setelah login. */
export function landingPath(session: Session) {
  return session.mustChangePassword
    ? CHANGE_PASSWORD_PATH
    : HOME_PATHS[session.role];
}

/**
 * Pindah dengan memuat ulang halaman penuh. Navigasi biasa menyimpan halaman
 * lama di memori, sehingga data akun sebelumnya bisa terlihat lagi.
 */
export function openFresh(path: string) {
  window.location.replace(path);
}

export class SessionError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "SessionError";
    this.status = status;
  }
}

export async function call<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
      ...init,
    });
  } catch {
    throw new SessionError(
      0,
      "Tidak bisa terhubung. Periksa koneksi internetmu.",
    );
  }

  const body = await response.json().catch(() => null);
  const parsed = schema.safeParse(body?.data);
  if (response.ok && parsed.success) return parsed.data;

  const message: unknown = body?.error?.message;
  throw new SessionError(
    response.status,
    response.status < 500 && typeof message === "string"
      ? message
      : "Terjadi gangguan di server. Coba lagi sebentar lagi.",
  );
}

export function post<T>(path: string, schema: z.ZodType<T>, body?: object) {
  return call(path, schema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
}

export function getSession() {
  return call("/api/me", sessionSchema);
}

export function login(email: string, password: string) {
  return post("/api/auth/login", sessionSchema, { email, password });
}

export function changePassword(newPassword: string) {
  return post("/api/me/password", z.unknown(), { newPassword });
}

export function logout() {
  return post("/api/auth/logout", z.unknown());
}
