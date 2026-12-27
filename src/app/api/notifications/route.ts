import { z } from 'zod'
import { ApiError, fail, ok } from '@/lib/api'
import { requireUser } from '@/lib/auth'

const schema = z.strictObject({
  unreadOnly: z.enum(['true', 'false']).default('false'),
  cursor: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export async function GET(request: Request) {
  try {
    const { supabase, userId } = await requireUser()
    const params = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    if (!params.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Filter tidak valid')
    const { unreadOnly, cursor, limit } = params.data

    let query = supabase.from('notifications')
      .select('id, message, entityType:entity_type, entityId:entity_id, readAt:read_at, createdAt:created_at')
      .eq('recipient_id', userId).order('created_at', { ascending: false }).limit(limit + 1)
    if (unreadOnly === 'true') query = query.is('read_at', null)
    if (cursor) query = query.lt('created_at', cursor)

    const [list, unread] = await Promise.all([
      query,
      supabase.from('notifications').select('id', { count: 'exact', head: true })
        .eq('recipient_id', userId).is('read_at', null),
    ])
    if (list.error) throw list.error
    if (unread.error) throw unread.error

    const items = list.data.slice(0, limit)
    return ok({
      items,
      unreadCount: unread.count ?? 0,
      nextCursor: list.data.length > limit ? items[items.length - 1].createdAt : null,
    })
  } catch (error) {
    return fail(error)
  }
}
