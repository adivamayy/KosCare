import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { BUCKET, EXTENSIONS } from '@/lib/complaints'
import { createAdminClient } from '@/lib/supabase/server'

const schema = z.strictObject({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z.number().int().positive().max(5 * 1024 * 1024),
})

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('tenant')
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Hanya JPEG, PNG, WebP maksimal 5 MB')

    const path = `${propertyId}/${userId}/${crypto.randomUUID()}.${EXTENSIONS[body.data.mimeType]}`
    const { data, error } = await createAdminClient().storage.from(BUCKET).createSignedUploadUrl(path)
    if (error) throw error
    return ok({ path, token: data.token }, 201)
  } catch (error) {
    return fail(error)
  }
}
