import { redirect } from "next/navigation";
import { connection } from "next/server";

import { ApiError } from "@/lib/api";
import { requireUser, type Role } from "@/lib/auth";

/** Halaman yang seharusnya dibuka pengguna ini, atau null kalau sudah benar. */
async function findRedirect(role: Role) {
  try {
    const user = await requireUser({ allowPasswordChange: true });
    if (user.mustChangePassword) return "/ganti-password";
    return user.role === role ? null : `/${user.role}`;
  } catch (error) {
    // Selain belum login, biarkan halaman menampilkan pesan errornya sendiri.
    if (error instanceof ApiError) {
      return error.status === 401 ? "/login" : null;
    }
    console.error(error);
    return null;
  }
}

/**
 * Mengarahkan pengguna ke portal yang sesuai (PRD AUTH-002). Ini hanya untuk
 * kenyamanan. Datanya tetap dijaga requireRole di setiap API.
 */
export async function PortalGuard({ role }: { role: Role }) {
  // Tunggu permintaan asli: sesi belum ada saat halaman disiapkan di build.
  await connection();
  const target = await findRedirect(role);
  if (target) redirect(target);
  return null;
}
