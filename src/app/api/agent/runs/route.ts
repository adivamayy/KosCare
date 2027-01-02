import { after } from 'next/server'
import { z } from 'zod'
import { runTriage } from '@/lib/agent/triage'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { answerQuery } from '@/lib/agent/intent'

export const maxDuration = 300

const schema = z.strictObject({
  instruction: z.string().trim().min(3).max(500),
  complaintId: z.uuid().nullish(),
})

const OPEN = ['SUBMITTED', 'TRIAGED']
const RANK: Record<string, number> = { EMERGENCY: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }

type Admin = ReturnType<typeof createAdminClient>
type Owner = { propertyId: string; userId: string }

/** Run macet lebih dari 5 menit dianggap gagal. */
async function clearStale(db: Admin, complaintId: string) {
  await db.from('agent_runs').update({ status: 'FAILED' }).eq('complaint_id', complaintId)
    .in('status', ['QUEUED', 'RUNNING']).lt('created_at', new Date(Date.now() - 5 * 60_000).toISOString())
}

/** Run induk: maksimal 3 keluhan terbuka, diproses berurutan (D-21). */
async function runBatch(db: Admin, parentId: string, owner: Owner, instruction: string) {
  const finish = async (status: string, summary: string) => {
    const { error } = await db.from('agent_runs')
      .update({ status, result: { summary }, finished_at: new Date().toISOString() }).eq('id', parentId)
    if (error) console.error(error)
  }

  try {
    const [complaints, drafts] = await Promise.all([
      db.from('complaints').select('id, final_urgency').eq('property_id', owner.propertyId)
        .in('status', OPEN).order('created_at').limit(100),
      db.from('maintenance_proposals').select('complaint_id').eq('property_id', owner.propertyId).eq('status', 'DRAFT'),
    ])
    if (complaints.error) throw complaints.error
    if (drafts.error) throw drafts.error

    const skip = new Set(drafts.data.map((d) => d.complaint_id))
    const eligible = complaints.data.filter((c) => !skip.has(c.id))
      .sort((a, b) => (RANK[a.final_urgency] ?? 4) - (RANK[b.final_urgency] ?? 4))

    let done = 0
    for (const c of eligible.slice(0, 3)) {
      await clearStale(db, c.id)
      const child = await db.from('agent_runs').insert({
        property_id: owner.propertyId, complaint_id: c.id, parent_run_id: parentId,
        requested_by: owner.userId, trigger: 'INSTRUCTION', instruction,
      }).select('id').single()
      if (child.error) {
        console.error(child.error)
        continue
      }
      await runTriage(child.data.id)
      done++
    }

    const left = eligible.length - done + skip.size
    await finish('COMPLETED', eligible.length === 0 && skip.size === 0
      ? 'Tidak ada keluhan terbuka yang perlu dianalisis.'
      : `${done} keluhan dianalisis. ${left} belum diproses (termasuk yang punya draf proposal).`)
  } catch (e) {
    console.error(e)
    await finish('FAILED', 'Analisis berhenti karena kesalahan.')
  }
}

const listSchema = z.strictObject({
  cursor: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

/** Riwayat instruksi owner, terbaru dulu. Run anak dan run otomatis tidak ikut. */
export async function GET(request: Request) {
  try {
    const { supabase, userId, propertyId } = await requireRole('owner')
    const params = listSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    if (!params.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Filter tidak valid')
    const { cursor, limit } = params.data

    let query = supabase.from('agent_runs')
      .select('id, instruction, status, createdAt:created_at')
      .eq('property_id', propertyId).eq('requested_by', userId)
      .eq('trigger', 'INSTRUCTION').is('parent_run_id', null).not('instruction', 'is', null)
      .order('created_at', { ascending: false }).limit(limit + 1)
    if (cursor) query = query.lt('created_at', cursor)
    const { data, error } = await query
    if (error) throw error

    const items = data.slice(0, limit)
    return ok({ items, nextCursor: data.length > limit ? items[items.length - 1].createdAt : null })
  } catch (error) {
    return fail(error)
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('owner')
    const body = schema.safeParse(await readJson(request))
    if (!body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Instruksi tidak valid')
    const { instruction, complaintId } = body.data
    const db = createAdminClient()

    const recent = await db.from('agent_runs').select('id', { count: 'exact', head: true })
      .eq('requested_by', userId).eq('trigger', 'INSTRUCTION').is('parent_run_id', null)
      .gte('created_at', new Date(Date.now() - 60 * 60_000).toISOString())
    if (recent.error) throw recent.error
    if ((recent.count ?? 0) >= 20) throw new ApiError(429, 'RATE_LIMITED', 'Maksimal 20 instruksi per jam')

    if (complaintId) {
      const { data: complaint } = await db.from('complaints').select('status')
        .eq('id', complaintId).eq('property_id', propertyId).maybeSingle()
      if (!complaint) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')
      if (!OPEN.includes(complaint.status)) {
        throw new ApiError(409, 'INVALID_STATE', 'Keluhan sudah diproses atau ditutup')
      }
      await clearStale(db, complaintId)
    }

        const answer = complaintId ? null : await answerQuery(db, propertyId, instruction)
    if (answer) {
      const now = new Date().toISOString()
      const saved = await db.from('agent_runs').insert({
        property_id: propertyId, requested_by: userId, trigger: 'INSTRUCTION', instruction,
        status: 'COMPLETED', plan: answer.plan, result: { summary: answer.summary },
        started_at: now, finished_at: now,
      }).select('id, status').single()
      if (saved.error) throw saved.error
      return ok({ runId: saved.data.id, status: saved.data.status }, 202)
    }
    
    const { data: run, error } = await db.from('agent_runs').insert({
      property_id: propertyId, complaint_id: complaintId ?? null, requested_by: userId,
      trigger: 'INSTRUCTION', instruction,
      ...(complaintId ? {} : { status: 'RUNNING', started_at: new Date().toISOString() }),
    }).select('id, status').single()
    if (error?.code === '23505') throw new ApiError(409, 'CONFLICT', 'Analisis sedang berjalan')
    if (error) throw error

    after(() => complaintId ? runTriage(run.id) : runBatch(db, run.id, { propertyId, userId }, instruction))
    return ok({ runId: run.id, status: run.status }, 202)
  } catch (error) {
    return fail(error)
  }
}
