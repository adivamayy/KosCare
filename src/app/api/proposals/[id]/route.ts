import { z } from 'zod'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { PROPOSAL_COLUMNS, proposalId } from '@/lib/proposals'
import { createAdminClient } from '@/lib/supabase/server'

type Context = { params: Promise<{ id: string }> }

const schema = z.strictObject({
  summary: z.string().trim().min(5).max(500).optional(),
  suggestedSteps: z.array(z.string().trim().min(1).max(200)).min(1).max(6).optional(),
  estimatedCost: z.number().min(0).max(9_999_999_999).optional(),
  costSource: z.string().trim().min(3).max(200).optional(),
}).refine((b) => (b.estimatedCost === undefined) === (b.costSource === undefined))

export async function GET(_request: Request, { params }: Context) {
  try {
    const { supabase } = await requireRole('owner')
    const { data, error } = await supabase.from('maintenance_proposals')
      .select(PROPOSAL_COLUMNS).eq('id', await proposalId(params)).maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'NOT_FOUND', 'Proposal tidak ditemukan')
    return ok(data)
  } catch (error) {
    return fail(error)
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const id = await proposalId(params)
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Isian tidak valid, biaya wajib disertai sumbernya')
    const { summary, suggestedSteps, estimatedCost, costSource } = body.data

    const db = createAdminClient()
    const { data, error } = await db.from('maintenance_proposals')
      .update({ summary, suggested_steps: suggestedSteps, estimated_cost: estimatedCost, cost_source: costSource, updated_at: new Date().toISOString() })
      .eq('id', id).eq('property_id', propertyId).eq('status', 'DRAFT')
      .select('id').maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(409, 'INVALID_STATE', 'Hanya draft yang bisa diedit')

    const log = await db.from('audit_logs').insert({
      property_id: propertyId, actor_type: 'user', actor_id: userId, action: 'proposal.update',
      entity_type: 'proposal', entity_id: id, result: 'OK', after: body.data,
    })
    if (log.error) throw log.error
    return ok(data)
  } catch (error) {
    return fail(error)
  }
}