import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

// Satu permintaan = satu aksi: pindah kamar ATAU akhiri sewa.
const schema = z.union([
  z.strictObject({ roomId: z.uuid() }),
  z.strictObject({ status: z.literal('ENDED'), endDate: z.iso.date() }),
])

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    const body = schema.safeParse(await readJson(request))
    if (!id.success || !body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data tidak valid')

    const db = createAdminClient()
    const found = await db.from('tenants').select('id, profile_id, room_id, start_date')
      .eq('id', id.data).eq('property_id', propertyId).eq('status', 'ACTIVE').maybeSingle()
    if (found.error) throw found.error
    const tenant = found.data
    if (!tenant) throw new ApiError(404, 'NOT_FOUND', 'Penghuni aktif tidak ditemukan')

    const now = new Date().toISOString()
    let change: Record<string, string>
    if ('roomId' in body.data) {
      const room = await db.from('rooms').select('id, occupancy_status')
        .eq('id', body.data.roomId).eq('property_id', propertyId).maybeSingle()
      if (room.error) throw room.error
      if (!room.data) throw new ApiError(404, 'NOT_FOUND', 'Kamar tidak ditemukan')
        if (room.data.occupancy_status === 'OCCUPIED') {
        throw new ApiError(409, 'CONFLICT', 'Kamar sudah terisi')
        }
      change = { room_id: body.data.roomId }
    } else {
      if (body.data.endDate < tenant.start_date) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Tanggal keluar sebelum tanggal masuk')
      }
      // Akun dinonaktifkan lebih dulu: kalau langkah berikutnya gagal, aksi masih bisa diulang.
      const off = await db.from('profiles').update({ is_active: false }).eq('id', tenant.profile_id)
      if (off.error) throw off.error
      change = { status: 'ENDED', end_date: body.data.endDate }
    }

    const updated = await db.from('tenants').update({ ...change, updated_at: now }).eq('id', tenant.id)
    if (updated.error) throw updated.error

    // Sinkronkan status kamar lama, dan kamar baru kalau pindah.
    const others = await db.from('tenants').select('id', { count: 'exact', head: true })
      .eq('room_id', tenant.room_id).eq('status', 'ACTIVE')
    if (others.error) throw others.error
    if (!others.count) {
      const free = await db.from('rooms').update({ occupancy_status: 'AVAILABLE', updated_at: now }).eq('id', tenant.room_id)
      if (free.error) throw free.error
    }
    if ('roomId' in body.data) {
      const taken = await db.from('rooms').update({ occupancy_status: 'OCCUPIED', updated_at: now }).eq('id', body.data.roomId)
      if (taken.error) throw taken.error
    }

    const log = await db.from('audit_logs').insert({
      property_id: propertyId, actor_type: 'user', actor_id: userId,
      action: 'roomId' in body.data ? 'tenant.move' : 'tenant.end',
      entity_type: 'tenant', entity_id: tenant.id, result: 'OK',
      before: { room_id: tenant.room_id }, after: change,
    })
    if (log.error) console.error(log.error)
    return ok({ tenant: { id: tenant.id } })
  } catch (error) {
    return fail(error)
  }
}