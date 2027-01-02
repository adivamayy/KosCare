import { ApiError, assertSameOrigin, fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { proposalId } from '@/lib/proposals'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { propertyId } = await requireRole('owner')
    const id = await proposalId(params)

    // submit_proposal hanya untuk service role, jadi kepemilikan dicek di sini
    const db = createAdminClient()
    const found = await db.from('maintenance_proposals').select('id')
      .eq('id', id).eq('property_id', propertyId).maybeSingle()
    if (found.error) throw found.error
    if (!found.data) throw new ApiError(404, 'NOT_FOUND', 'Proposal tidak ditemukan')

    const { data, error } = await db.rpc('submit_proposal', { p_proposal: id })
    if (error?.message.includes('INVALID_STATE')) throw new ApiError(409, 'INVALID_STATE', 'Proposal tidak bisa diajukan')
    if (error) throw error
    return ok({ approvalId: data })
  } catch (error) {
    return fail(error)
  }
}