import { fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const { supabase } = await requireRole('owner')
    const expired = await supabase.rpc('expire_approvals')   
    if (expired.error) throw expired.error                     
    const status = new URL(request.url).searchParams.get('status') ?? 'PENDING'
    const { data, error } = await supabase.from('approval_requests')
      .select(`id, status, proposalVersion:proposal_version, expiresAt:expires_at, decisionNote:decision_note,
        proposal:maintenance_proposals(id, summary, serviceCategory:service_category, suggestedSteps:suggested_steps,
          evidence, missingInfo:missing_info, complaint:complaints(id, code, title, rooms(number)))`)
      .eq('status', status).order('created_at', { ascending: false }).limit(50)
    if (error) throw error
    const items = data.map((a) => ({ ...a, expired: a.status === 'PENDING' && new Date(a.expiresAt) <= new Date() }))
    return ok({ items })
  } catch (error) {
    return fail(error)
  }
}
