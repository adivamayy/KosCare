import { unstable_rethrow } from 'next/navigation'

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message)
  }
}

export const ok = (data: unknown, status = 200) => Response.json({ data }, { status })

/** Wajib untuk semua mutasi (anti CSRF). */

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('host')
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) {
    throw new ApiError(403, 'FORBIDDEN', 'Origin tidak diizinkan')
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Body harus JSON')
  }
}

export function fail(error: unknown) {
  unstable_rethrow(error)
  if (error instanceof ApiError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status })
  }
  console.error(error)
  return Response.json({ error: { code: 'INTERNAL', message: 'Terjadi kesalahan' } }, { status: 500 })
}
