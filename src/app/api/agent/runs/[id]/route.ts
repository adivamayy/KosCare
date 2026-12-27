import { z } from 'zod'
import { ApiError, fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { unstable_rethrow } from 'next/navigation'

const DEFAULT_PLAN = ['Cek kamar', 'Cek riwayat', 'Klasifikasi keluhan', 'Susun proposal', 'Minta persetujuan owner']

type Output = { ok?: boolean; data?: unknown; error?: string } | null
type Triage = { category?: string; urgency?: string; summary?: string } | null

function summarize(tool: string, output: Output, triage: Triage): string {
  if (!output?.ok) return `Gagal: ${output?.error ?? 'tidak diketahui'}`
  switch (tool) {
    case 'get_room_details':
      return `Data kamar ${(output.data as { number?: string } | undefined)?.number ?? '-'} diambil`
    case 'get_maintenance_history': {
      const data = output.data as unknown[] | { entries?: unknown[] } | undefined
      const entries = Array.isArray(data) ? data : data?.entries ?? []
      return entries.length ? `${entries.length} keluhan sebelumnya di kamar ini` : 'Belum ada riwayat'
    }
    case 'classify_complaint':
      return triage ? `Kategori ${triage.category}, urgensi ${triage.urgency}` : 'Triage tersimpan'
    case 'search_technicians':
      return 'Pencarian penyedia lewat link Google Maps'
    case 'create_maintenance_proposal':
      return 'Draf proposal dibuat'
    case 'request_owner_approval':
      return 'Menunggu keputusan owner'
    default:
      return 'Selesai'
  }
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase } = await requireRole('owner')
    const id = z.uuid().safeParse((await params).id)
    if (!id.success) throw new ApiError(404, 'NOT_FOUND', 'Run tidak ditemukan')

    // RLS: hanya run di properti owner
    const { data: run, error } = await supabase.from('agent_runs')
      .select('id, complaint_id, status, plan, result, error_code, created_at')
      .eq('id', id.data).maybeSingle()
    if (error) throw error
    if (!run) throw new ApiError(404, 'NOT_FOUND', 'Run tidak ditemukan')

    // Run macet lebih dari 5 menit dianggap gagal
    let status: string = run.status
    if (['QUEUED', 'RUNNING'].includes(status) && Date.now() - Date.parse(run.created_at) > 5 * 60_000) {
      status = 'FAILED'
      await createAdminClient().from('agent_runs').update({ status }).eq('id', run.id)
        .in('status', ['QUEUED', 'RUNNING'])
    }

    let steps: { seq: number; tool: string; status: string; durationMs: number | null; summary: string; runId?: string }[]
    if (run.complaint_id) {
      const r = await supabase.from('agent_steps')
        .select('seq, tool_name, status, duration_ms, output_redacted').eq('run_id', run.id).order('seq')
      if (r.error) throw r.error
      steps = r.data.map((s) => ({
        seq: s.seq, tool: s.tool_name, status: s.status, durationMs: s.duration_ms,
        summary: summarize(s.tool_name, s.output_redacted as Output, run.result),
      }))
    } else {
      // Run induk: satu langkah per keluhan (run anak)
      const r = await supabase.from('agent_runs').select('id, status, complaints(code)')
        .eq('parent_run_id', run.id).order('created_at')
      if (r.error) throw r.error
      steps = r.data.map((child, i) => {
        // Relasi many-to-one: saat runtime berupa satu objek, bukan array
        const complaint = child.complaints as unknown as { code: string } | null
        return {
          seq: i + 1, tool: 'analyze_complaint', status: child.status, durationMs: null,
          summary: `Keluhan ${complaint?.code ?? '-'}: ${child.status}`, runId: child.id,
        }
      })
    }

    const proposal = await supabase.from('maintenance_proposals').select('id')
      .eq('agent_run_id', run.id).order('version', { ascending: false }).limit(1).maybeSingle()
    if (proposal.error) throw proposal.error

    // Ringkasan akhir dibangun dari data tersimpan, bukan klaim model
    let summary: string | null = null
    if (!['QUEUED', 'RUNNING'].includes(status)) {
      const parts = run.complaint_id
        ? [(run.result as Triage)?.summary, ...steps.filter((s) => s.status === 'ERROR').map((s) => s.summary)]
        : [(run.result as Triage)?.summary]
      if (status === 'WAITING_APPROVAL') parts.push('Proposal menunggu persetujuan owner.')
      if (status === 'NEEDS_HUMAN') parts.push('Perlu ditindaklanjuti manual.')
      if (status === 'FAILED') parts.push('Proses gagal, silakan ulangi.')
      summary = parts.filter(Boolean).join(' ') || null
    }

    return ok({
      runId: run.id,
      status,
      errorCode: run.error_code,
      plan: run.plan ?? (run.complaint_id ? DEFAULT_PLAN : ['Pilih maksimal 3 keluhan terbuka', 'Analisis satu per satu']),
      steps,
      proposalId: proposal.data?.id ?? null,
      question: null,
      summary,
    })
  } catch (error) {
    return fail(error)
  }
}
