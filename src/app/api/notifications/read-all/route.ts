import { assertSameOrigin, fail, ok } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { userId } = await requireUser()
    // Browser tidak punya hak tulis (RLS), jadi pakai secret key, dibatasi ke penerima dari sesi.
    const { error } = await createAdminClient().from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('recipient_id', userId).is('read_at', null)
    if (error) throw error
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
