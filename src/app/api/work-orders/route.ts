import { fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const { supabase } = await requireRole('owner')
    const status = new URL(request.url).searchParams.get('status')
    let query = supabase.from('work_orders')
      .select(`id, woNumber:wo_number, status, serviceCategory:service_category, providerName:provider_name,
        providerContact:provider_contact, scheduledAt:scheduled_at, completionNote:completion_note,
        actualCost:actual_cost, createdAt:created_at, complaint:complaints(id, code, title), room:rooms(number)`)
      .order('created_at', { ascending: false }).limit(50)
    if (status) query = query.eq('status', status)
    const { data, error } = await query
    if (error) throw error
    return ok({ items: data })
  } catch (error) {
    return fail(error)
  }
}
