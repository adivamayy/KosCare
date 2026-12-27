import { after } from 'next/server'
import { z } from 'zod'
import { runTriage } from '@/lib/agent/triage'
import { ApiError, assertSameOrigin, fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'

export const maxDuration = 300

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')

    const db = createAdminClient()
    const { data: complaint } = await db.from('complaints').select('id')
      .eq('id', id.data).eq('property_id', propertyId).maybeSingle()
    if (!complaint) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')

    // Run macet lebih dari 5 menit dianggap gagal
    await db.from('agent_runs').update({ status: 'FAILED' }).eq('complaint_id', id.data)
      .in('status', ['QUEUED', 'RUNNING']).lt('created_at', new Date(Date.now() - 5 * 60_000).toISOString())

    const { data: run, error } = await db.from('agent_runs')
      .insert({ property_id: propertyId, complaint_id: id.data, requested_by: userId, trigger: 'MANUAL' })
      .select('id').single()
    if (error?.code === '23505') throw new ApiError(409, 'CONFLICT', 'Analisis sedang berjalan')
    if (error) throw error
    after(() => runTriage(run.id))
    return ok({ runId: run.id }, 202)
  } catch (error) {
    return fail(error)
  }
}
