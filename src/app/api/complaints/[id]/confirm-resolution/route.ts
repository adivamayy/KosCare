import { after } from 'next/server'
import { z } from 'zod'
import { runTriage } from '@/lib/agent/triage'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export const maxDuration = 300

const schema = z.strictObject({ resolved: z.boolean(), note: z.string().trim().max(500).nullish() })

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { supabase, userId, propertyId } = await requireRole('tenant')
    const id = z.uuid().safeParse((await params).id)
    const body = schema.safeParse(await readJson(request))
    if (!id.success || !body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data tidak valid')
    const { resolved, note } = body.data

    const { data, error } = await supabase.rpc('confirm_resolution', {
      p_complaint: id.data, p_resolved: resolved, p_note: note ?? null,
    })
    if (error) throw error
    if (data.error) {
      const status = data.error === 'NOT_FOUND' ? 404 : data.error === 'VALIDATION_ERROR' ? 400 : 409
      throw new ApiError(status, data.error, 'Konfirmasi tidak bisa diproses')
    }

    // Dibuka kembali: agent menganalisis ulang
    if (!resolved) {
      const run = await createAdminClient().from('agent_runs').insert({
        property_id: propertyId, complaint_id: id.data, requested_by: userId,
        trigger: 'REOPEN', instruction: note,
      }).select('id').single()
      if (run.error) console.error(run.error)
      else after(() => runTriage(run.data.id))
    }
    return ok(data)
  } catch (error) {
    return fail(error)
  }
}
