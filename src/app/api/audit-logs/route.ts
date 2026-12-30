import { z } from 'zod'
import { ApiError, fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'

const schema = z.strictObject({
  entityType: z.string().max(30).optional(),
  entityId: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.iso.datetime({ offset: true }).optional(),
})

export async function GET(request: Request) {
  try {
    const { supabase, propertyId } = await requireRole('owner')
    const params = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    if (!params.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Filter tidak valid')
    const { entityType, entityId, limit, cursor } = params.data

    let query = supabase.from('audit_logs')
      .select('id, actorType:actor_type, actorId:actor_id, action, entityType:entity_type, entityId:entity_id, result, before, after, createdAt:created_at')
      .eq('property_id', propertyId)
      .order('created_at', { ascending: false })
      .limit(limit + 1)
    if (entityType) query = query.eq('entity_type', entityType)
    if (entityId) query = query.eq('entity_id', entityId)
    if (cursor) query = query.lt('created_at', cursor)

    const { data, error } = await query
    if (error) throw error
    const items = data.slice(0, limit)
    return ok({ items, nextCursor: data.length > limit ? items[items.length - 1].createdAt : null })
  } catch (error) {
    return fail(error)
  }
}