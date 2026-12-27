import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

const schema = z.strictObject({ newPassword: z.string().min(10).max(72) })

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { supabase, userId } = await requireUser({ allowPasswordChange: true })
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Password minimal 10 karakter')

    const { error } = await supabase.auth.updateUser({ password: body.data.newPassword })
    if (error) throw new ApiError(400, 'VALIDATION_ERROR', 'Password ditolak, coba yang lain')

    const { error: dbError } = await createAdminClient()
      .from('profiles').update({ must_change_password: false }).eq('id', userId)
    if (dbError) throw dbError
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
