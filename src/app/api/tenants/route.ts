import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

const schema = z.strictObject({
  email: z.email(),
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).nullish(),
  roomId: z.uuid(),
  startDate: z.iso.date(),
})

export async function GET() {
  try {
    const { supabase, propertyId } = await requireRole('owner')
    const { data, error } = await supabase.from('tenants')
      .select('id, startDate:start_date, profile:profiles(fullName:full_name, phone), room:rooms(number)')
      .eq('property_id', propertyId).eq('status', 'ACTIVE')
      .order('start_date', { ascending: false })
    if (error) throw error
    return ok({ items: data })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { userId } = await requireRole('owner')
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data penghuni tidak valid')

    const admin = createAdminClient()
    const room = await admin.from('rooms').select('occupancy_status').eq('id', body.data.roomId).maybeSingle()
    if (room.error) throw room.error
    if (room.data?.occupancy_status === 'OCCUPIED') {
      throw new ApiError(409, 'CONFLICT', 'Kamar sudah terisi')
    }
    const temporaryPassword = randomBytes(12).toString('base64url')
    const created = await admin.auth.admin.createUser({
      email: body.data.email, password: temporaryPassword, email_confirm: true,
    })
    if (created.error?.code === 'email_exists') throw new ApiError(409, 'CONFLICT', 'Email sudah dipakai')
    if (created.error) throw created.error

    const { data, error } = await admin.rpc('create_tenant', {
      p_owner: userId, p_user: created.data.user.id, p_room: body.data.roomId,
      p_name: body.data.fullName, p_phone: body.data.phone || null, p_start: body.data.startDate,
    })
    if (error) {
      await admin.auth.admin.deleteUser(created.data.user.id)
      if (error.message === 'ROOM_NOT_FOUND') throw new ApiError(404, 'NOT_FOUND', 'Kamar tidak ditemukan')
      throw error
    }
    return ok({ tenant: { id: data }, temporaryPassword }, 201)
  } catch (error) {
    return fail(error)
  }
}
