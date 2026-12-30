import { fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { PROPOSAL_COLUMNS } from '@/lib/proposals'

export async function GET(request: Request) {
  try {
    const { supabase, propertyId } = await requireRole('owner')
    const status = new URL(request.url).searchParams.get('status')
    let query = supabase.from('maintenance_proposals').select(PROPOSAL_COLUMNS)
      .eq('property_id', propertyId).order('created_at', { ascending: false }).limit(50)
    if (status) query = query.eq('status', status)
    const { data, error } = await query
    if (error) throw error
    return ok({ items: data })
  } catch (error) {
    return fail(error)
  }
}