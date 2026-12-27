import { after } from 'next/server'
import { z } from 'zod'
import { runTriage } from '@/lib/agent/triage'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export const maxDuration = 300

const schema = z.strictObject({
  decision: z.enum(['APPROVE', 'REJECT', 'REVISE']),
  expectedVersion: z.number().int().positive(),
  note: z.string().trim().max(500).nullish(),
  selectedPlaceId: z.string().max(300).nullish(),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { supabase, userId, propertyId } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    const body = schema.safeParse(await readJson(request))
    if (!id.success || !body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data tidak valid')
    const { decision, expectedVersion, note, selectedPlaceId } = body.data

    // Dipanggil dengan JWT owner, bukan secret key
    const { data, error } = await supabase.rpc('decide_approval', {
      p_approval: id.data, p_decision: decision, p_version: expectedVersion,
      p_note: note ?? null, p_place: selectedPlaceId ?? null,
    })
    if (error) throw error
    if (data.error) {
      const status = data.error === 'NOT_FOUND' ? 404 : ['NOTE_REQUIRED', 'INVALID_PLACE'].includes(data.error) ? 400 : 409
      throw new ApiError(status, data.error, 'Keputusan tidak bisa diproses')
    }

    if (decision === 'REVISE') {
      const run = await createAdminClient().from('agent_runs').insert({
        property_id: propertyId, complaint_id: data.complaintId, requested_by: userId,
        trigger: 'REVISION', instruction: note,
      }).select('id').single()
      if (run.error) console.error(run.error)
      else after(() => runTriage(run.data.id))
    }
    return ok({ status: data.status, workOrderId: data.workOrderId })
  } catch (error) {
    return fail(error)
  }
}
