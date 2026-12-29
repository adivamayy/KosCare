import { after } from 'next/server'
import { z } from 'zod'
import { runTriage } from '@/lib/agent/triage'
import { ApiError, assertSameOrigin, fail, ok, readJson } from '@/lib/api'
import { requireRole, requireUser } from '@/lib/auth'
import { BUCKET, CATEGORIES, COLUMNS, STATUSES, URGENCIES, detectMime, toApi } from '@/lib/complaints'
import { createAdminClient } from '@/lib/supabase/server'

const createSchema = z.strictObject({
  category: z.enum(CATEGORIES),
  title: z.string().trim().min(5).max(80),
  description: z.string().trim().min(10).max(1000),
  areaLabel: z.string().trim().max(80).nullish(),
  attachmentPaths: z.array(z.string().max(200)).max(3).default([]),
})

const listSchema = z.strictObject({
  q: z.string().max(50).optional(),
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(STATUSES).optional(),
  urgency: z.enum(URGENCIES).optional(),
  cursor: z.iso.datetime({ offset: true }).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export const maxDuration = 300

export async function POST(request: Request) {
  try {
    assertSameOrigin(request)
    const { userId, propertyId } = await requireRole('tenant')
    const key = z.uuid().safeParse(request.headers.get('idempotency-key'))
    const body = createSchema.safeParse(await readJson(request))
    if (!key.success || !body.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Data keluhan tidak valid')

    const admin = createAdminClient()
    const files = []
    for (const path of new Set(body.data.attachmentPaths)) {
      if (!path.startsWith(`${propertyId}/${userId}/`) || path.includes('..')) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Foto tidak valid')
      }
      const { data: blob } = await admin.storage.from(BUCKET).download(path)
      const mime = blob && detectMime(new Uint8Array(await blob.slice(0, 12).arrayBuffer()))
      if (!blob || !mime) throw new ApiError(400, 'VALIDATION_ERROR', 'Foto tidak valid')
      files.push({ path, mime, size: blob.size })
    }

    const { data, error } = await admin.rpc('create_complaint', {
      p_tenant: userId,
      p_key: key.data,
      p_category: body.data.category,
      p_title: body.data.title,
      p_description: body.data.description,
      p_area: body.data.areaLabel || null,
      p_files: files,
    })
    if (error?.message === 'RATE_LIMITED') throw new ApiError(429, 'RATE_LIMITED', 'Maksimal 5 keluhan per jam')
    if (error?.message === 'NO_TENANCY') throw new ApiError(403, 'FORBIDDEN', 'Belum terdaftar di kamar')
        if (error?.code === '23505' && error.message.includes('storage_path')) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Foto tidak valid')
    }
    if (error) throw error
    const { data: run } = await admin.from('agent_runs').select('id')
      .eq('complaint_id', data.id).eq('status', 'QUEUED').maybeSingle()
    if (run) after(() => runTriage(run.id))
    return ok({ id: data.id, code: data.code, status: data.status, safetyFlag: data.safety_flag }, 201)
  } catch (error) {
    return fail(error)
  }
}

export async function GET(request: Request) {
  try {
    const { supabase } = await requireUser()
    const params = listSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
    if (!params.success) throw new ApiError(400, 'VALIDATION_ERROR', 'Filter tidak valid')
    const { q, category, status, urgency, cursor, limit } = params.data

    // RLS membatasi: tenant hanya miliknya, owner hanya propertinya
    let query = supabase.from('complaints').select(COLUMNS).order('created_at', { ascending: false }).limit(limit + 1)
    if (status) query = query.eq('status', status)
    if (urgency) query = query.eq('final_urgency', urgency)
    if (category) query = query.eq('tenant_category', category)
    if (cursor) query = query.lt('created_at', cursor)
    if (q && /^kc-\d+$/i.test(q)) query = query.eq('code', q.toUpperCase())
    else if (q) query = query.ilike('title', `%${q.replace(/[\\%_]/g, '\\$&')}%`)

    const { data, error } = await query
    if (error) throw error
    const items = data.slice(0, limit)
    return ok({ items: items.map(toApi), nextCursor: data.length > limit ? items[items.length - 1].created_at : null })
  } catch (error) {
    return fail(error)
  }
}
