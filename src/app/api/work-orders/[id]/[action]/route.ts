import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'

const schemas = {
  confirm: z.strictObject({
    providerName: z.string().trim().min(2).max(100),
    providerContact: z.string().trim().max(100).nullish(),
    scheduledAt: z.iso.datetime({ offset: true }),
    confirmationNote: z.string().trim().max(500).nullish(),
  }),
  start: z.strictObject({}),
  complete: z.strictObject({
    completionNote: z.string().trim().min(5).max(1000),
    actualCost: z.number().min(0).max(9_999_999_999).nullish(),
  }),
  cancel: z.strictObject({ reason: z.string().trim().min(5).max(500) }),
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string; action: string }> }) {
  try {
    assertSameOrigin(request)
    const { supabase } = await requireRole('owner')
    const { id, action } = await params
    if (!z.uuid().safeParse(id).success || !Object.hasOwn(schemas, action)) {
      throw new ApiError(404, 'NOT_FOUND', 'Tidak ditemukan')
    }
    const body = schemas[action as keyof typeof schemas].safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data tidak valid')

    const { data, error } = await supabase.rpc('work_order_action', { p_wo: id, p_action: action, p_data: body.data })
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
