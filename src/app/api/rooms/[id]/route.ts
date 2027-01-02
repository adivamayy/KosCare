import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

const schema = z.strictObject({
  number: z.string().trim().toUpperCase().min(1).max(10).optional(),
  occupancyStatus: z.enum(['OCCUPIED', 'AVAILABLE']).nullable().optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    const body = schema.safeParse(await readJson(request))
    if (!id.success || !body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data kamar tidak valid')

    const db = createAdminClient()
    const { data, error } = await db.from('rooms')
      .update({
        number: body.data.number,
        occupancy_status: body.data.occupancyStatus,
        updated_at: new Date().toISOString(),
      })
      // Filter property_id mencegah owner mengubah kamar properti lain.
      .eq('id', id.data).eq('property_id', propertyId)
      .select('id, number, occupancyStatus:occupancy_status').maybeSingle()
    if (error?.code === '23505') throw new ApiError(409, 'CONFLICT', 'Nomor kamar sudah ada')
    if (error) throw error
    if (!data) throw new ApiError(404, 'NOT_FOUND', 'Kamar tidak ditemukan')

    const log = await db.from('audit_logs').insert({
      property_id: propertyId, actor_type: 'user', actor_id: userId, action: 'room.update',
      entity_type: 'room', entity_id: data.id, result: 'OK', after: body.data,
    })
    if (log.error) console.error(log.error)
    return ok(data)
  } catch (error) {
    return fail(error)
  }
}