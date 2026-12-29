import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'

const schema = z.strictObject({ reason: z.string().trim().min(5).max(500) })

export async function closeComplaint(request: Request, params: Promise<{ id: string }>, action: 'reject' | 'close') {
  try {
    assertSameOrigin(request)
    const { supabase } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Alasan 5 sampai 500 karakter')

    const { data, error } = await supabase.rpc('close_complaint', {
      p_complaint: id.data, p_action: action, p_reason: body.data.reason,
    })
    if (error) throw error
    if (data.error) {
      const status = data.error === 'NOT_FOUND' ? 404 : data.error === 'VALIDATION_ERROR' ? 400 : 409
      throw new ApiError(status, data.error, 'Aksi tidak bisa diproses')
    }
    return ok(data)
  } catch (error) {
    return fail(error)
  }
}