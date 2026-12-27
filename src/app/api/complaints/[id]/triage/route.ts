import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { CATEGORIES, URGENCIES } from '@/lib/complaints'
import { createAdminClient } from '@/lib/supabase/server'

const schema = z.strictObject({ finalCategory: z.enum(CATEGORIES), finalUrgency: z.enum(URGENCIES) })

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    const body = schema.safeParse(await readJson(request))
    if (!id.success || !body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data tidak valid')

    const db = createAdminClient()
    const { data: before } = await db.from('complaints').select('status, final_category, final_urgency')
      .eq('id', id.data).eq('property_id', propertyId).maybeSingle()
    if (!before) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')
    if (['RESOLVED', 'REJECTED', 'DUPLICATE'].includes(before.status)) {
      throw new ApiError(409, 'INVALID_STATE', 'Keluhan sudah ditutup')
    }

    const after = {
      final_category: body.data.finalCategory,
      final_urgency: body.data.finalUrgency,
      status: before.status === 'SUBMITTED' ? 'TRIAGED' : before.status,
    }
    const updated = await db.from('complaints').update(after).eq('id', id.data).eq('status', before.status).select('id')
    if (updated.error) throw updated.error
    if (!updated.data.length) throw new ApiError(409, 'INVALID_STATE', 'Status berubah, muat ulang')

    if (after.status !== before.status) {
      const event = await db.from('complaint_events').insert({
        complaint_id: id.data, actor_id: userId, type: 'TRIAGED', from_status: before.status, to_status: after.status,
      })
      if (event.error) throw event.error
    }
    const audit = await db.from('audit_logs').insert({
      property_id: propertyId, actor_type: 'user', actor_id: userId, action: 'complaint.triage',
      entity_type: 'complaint', entity_id: id.data, result: 'OK', before, after,
    })
    if (audit.error) throw audit.error
    return ok({ id: id.data, ...body.data, status: after.status })
  } catch (error) {
    return fail(error)
  }
}
