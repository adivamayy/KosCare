import { z } from 'zod'
import { ApiError } from '@/lib/api'

export const PROPOSAL_COLUMNS = 'id, complaintId:complaint_id, version, status, summary, serviceCategory:service_category, suggestedSteps:suggested_steps, evidence, missingInfo:missing_info, placeIds:place_ids, estimatedCost:estimated_cost, costSource:cost_source, createdAt:created_at, complaint:complaints(code, title, status)'

export async function proposalId(params: Promise<{ id: string }>) {
  const id = z.uuid().safeParse((await params).id)
  if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Proposal tidak ditemukan')
  return id.data
}