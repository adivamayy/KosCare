import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

const COLUMNS = 'id, number, occupancyStatus:occupancy_status'

const schema = z.strictObject({
  number: z.string().trim().toUpperCase().min(1).max(10),
  occupancyStatus: z.enum(['OCCUPIED', 'AVAILABLE']).nullish(),
})

export async function GET() {
  try {
    const { supabase, propertyId } = await requireRole('owner')
    const { data, error } = await supabase.from('rooms').select(COLUMNS)
      .eq('property_id', propertyId).order('number')
    if (error) throw error
    return ok({ items: data })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Nomor kamar 1-10 karakter')

    // Browser tidak punya hak tulis (RLS), jadi pakai secret key. propertyId dari sesi.
    const db = createAdminClient()
    const { data, error } = await db.from('rooms')
      .insert({
        property_id: propertyId,
        number: body.data.number,
        occupancy_status: body.data.occupancyStatus ?? null,
      })
      .select(COLUMNS).single()
    if (error?.code === '23505') throw new ApiError(409, 'CONFLICT', 'Nomor kamar sudah ada')
    if (error) throw error

    const log = await db.from('audit_logs').insert({
      property_id: propertyId, actor_type: 'user', actor_id: userId, action: 'room.create',
      entity_type: 'room', entity_id: data.id, result: 'OK', after: body.data,
    })
    if (log.error) console.error(log.error)
    return ok(data, 201)
  } catch (error) {
    return fail(error)
  }
}