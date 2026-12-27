import { createAdminClient } from '@/lib/supabase/server'

type Admin = ReturnType<typeof createAdminClient>
const date = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })

/** null = instruksi analisis, diteruskan ke agent. */
export async function answerQuery(db: Admin, propertyId: string, instruction: string) {
  if (/riwayat|history/i.test(instruction)) {
    const number = instruction.match(/(?:kamar|room)\s+([a-z0-9-]+)/i)?.[1]
    if (!number) return { plan: ['Pahami instruksi'], summary: 'Kamar nomor berapa? Contoh: Riwayat kamar B12' }

    const room = await db.from('rooms').select('id')
      .eq('property_id', propertyId).ilike('number', number).maybeSingle()
    if (room.error) throw room.error
    if (!room.data) return { plan: ['Cari kamar'], summary: `Kamar ${number} tidak ditemukan.` }

    const since = new Date(Date.now() - 180 * 864e5).toISOString()
    const list = await db.from('complaints').select('code, title, status, created_at')
      .eq('room_id', room.data.id).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(10)
    if (list.error) throw list.error
    return {
      plan: ['Cari kamar', 'Ambil riwayat'],
      summary: list.data.map((c) => `${c.code} ${c.title} (${c.status}, ${date(c.created_at)})`).join('\n')
        || `Belum ada riwayat di kamar ${number} dalam 180 hari terakhir.`,
    }
  }

  if (/anali[sz]|analy[sz]|proposal|penyedia|teknisi|provider/i.test(instruction)) return null

  if (/urgent|mendesak|darurat/i.test(instruction)) {
    const open = await db.from('complaints').select('id, code, title, final_urgency')
      .eq('property_id', propertyId).not('status', 'in', '(RESOLVED,REJECTED,DUPLICATE)')
      .order('created_at').limit(100)
    if (open.error) throw open.error

    // Urgensi dari AI ada di agent_runs.result, koreksi owner di final_urgency
    const runs = await db.from('agent_runs').select('complaint_id, result')
      .in('complaint_id', open.data.map((c) => c.id)).not('result', 'is', null)
      .order('created_at')
    if (runs.error) throw runs.error
    const ai = new Map(runs.data.map((r) => [r.complaint_id, (r.result as { urgency?: string }).urgency]))

    const urgent = open.data.filter((c) => ['HIGH', 'EMERGENCY'].includes(c.final_urgency ?? ai.get(c.id) ?? ''))
    return {
      plan: ['Ambil keluhan terbuka', 'Saring yang urgent'],
      summary: urgent.map((c) => `${c.code} ${c.title} (${c.final_urgency ?? ai.get(c.id)})`).join('\n')
        || 'Tidak ada keluhan urgent saat ini.',
    }
  }

  return {
    plan: ['Pahami instruksi'],
    summary: 'Aku bisa: analisis semua keluhan, tampilkan keluhan urgent, atau riwayat kamar (contoh: Riwayat kamar B12).',
  }
}