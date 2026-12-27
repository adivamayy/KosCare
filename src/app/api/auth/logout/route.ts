import { assertSameOrigin, fail, ok } from '@/lib/api'
import { createUserClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const supabase = await createUserClient()
    await supabase.auth.signOut()
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
