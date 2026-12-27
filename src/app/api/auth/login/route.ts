import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { createUserClient } from '@/lib/supabase/server'

const schema = z.strictObject({ email: z.email(), password: z.string().min(1).max(72) })

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Email atau password tidak valid')

    const supabase = await createUserClient()
    const { data, error } = await supabase.auth.signInWithPassword(body.data)
    if (error?.status === 429) throw new ApiError(429, 'RATE_LIMITED', 'Terlalu sering, coba lagi nanti')
    if (error) throw new ApiError(401, 'UNAUTHENTICATED', 'Email atau password salah')

    const { data: profile } = await supabase
      .from('profiles').select('role, is_active, must_change_password').eq('id', data.user.id).single()
    if (!profile?.is_active) {
      await supabase.auth.signOut()
      throw new ApiError(403, 'FORBIDDEN', 'Akun tidak aktif')
    }
    return ok({ role: profile.role, mustChangePassword: profile.must_change_password })
  } catch (error) {
    return fail(error)
  }
}
