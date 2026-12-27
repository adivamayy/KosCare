import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { supabase, userId } = await requireUser()
    const id = z.uuid().safeParse((await params).id)
    if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Notifikasi tidak ditemukan')

    const { data, error } = await supabase.from('notifications').select('id, read_at')
      .eq('id', id.data).eq('recipient_id', userId).maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'NOT_FOUND', 'Notifikasi tidak ditemukan')

    if (!data.read_at) {
      // Browser tidak punya hak tulis (RLS), jadi pakai secret key dengan cek penerima.
      const { error: updateError } = await createAdminClient().from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', id.data).eq('recipient_id', userId).is('read_at', null)
      if (updateError) throw updateError
    }
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
