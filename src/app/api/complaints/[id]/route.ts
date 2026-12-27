import { z } from 'zod'
import { ApiError, fail, ok } from '@/lib/api'
import { requireUser } from '@/lib/auth'
import { BUCKET, COLUMNS, toApi } from '@/lib/complaints'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, role } = await requireUser()
    const id = z.uuid().safeParse((await params).id)
    if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')

    const { data, error } = await supabase.from('complaints').select(COLUMNS).eq('id', id.data).maybeSingle()
    if (error) throw error
    if (!data) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')

    const [events, files] = await Promise.all([
      supabase.from('complaint_events').select('type, from_status, to_status, public_note, created_at')
        .eq('complaint_id', id.data).order('created_at'),
      supabase.from('complaint_attachments').select('storage_path').eq('complaint_id', id.data),
    ])
    if (events.error) throw events.error
    if (files.error) throw files.error

    const storage = createAdminClient().storage.from(BUCKET)
    const photos = await Promise.all(files.data.map(async (f) =>
      (await storage.createSignedUrl(f.storage_path, 600)).data?.signedUrl))

    // RLS: agent_runs hanya terbaca owner
    let analysis = null
    if (role === 'owner') {
      const run = await supabase.from('agent_runs').select('status, result, error_code')
        .eq('complaint_id', id.data).order('created_at', { ascending: false }).limit(1).maybeSingle()
      if (run.error) throw run.error
      analysis = run.data && toApi(run.data)
    }

    return ok({ analysis, ...toApi(data), timeline: events.data.map(toApi), photos: photos.filter(Boolean) })
  } catch (error) {
    return fail(error)
  }
}
