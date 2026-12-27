import { z } from 'zod'
import { ApiError, fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Work order tidak ditemukan')
    const { data, error } = await supabase.from('work_orders')
      .select(`id, woNumber:wo_number, status, serviceCategory:service_category, selectedPlaceId:selected_place_id,
        providerName:provider_name, providerContact:provider_contact, confirmationNote:confirmation_note,
        scheduledAt:scheduled_at, completionNote:completion_note, actualCost:actual_cost,
        completedAt:completed_at, createdAt:created_at, complaint:complaints(id, code, title), room:rooms(number)`)
      .eq('id', id.data).maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'NOT_FOUND', 'Work order tidak ditemukan')
    return ok(data)
  } catch (error) {
    return fail(error)
  }
}
