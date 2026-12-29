import { fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'

export async function GET() {
  try {
    const { supabase, propertyId } = await requireRole('owner')
    const since = new Date(Date.now() - 30 * 864e5).toISOString()

    const [rooms, tenants, complaints, approvals, workOrders] = await Promise.all([
      supabase.from('rooms').select('occupancy_status').eq('property_id', propertyId),
      supabase.from('tenants').select('id', { count: 'exact', head: true })
        .eq('property_id', propertyId).eq('status', 'ACTIVE'),
      supabase.from('complaints')
        .select('id, code, title, status, tenant_category, final_category, final_urgency, created_at, updated_at, room:rooms(number)')
        .eq('property_id', propertyId)
        .or(`status.not.in.(RESOLVED,REJECTED,DUPLICATE),created_at.gte.${since},updated_at.gte.${since}`)
        .order('created_at', { ascending: false }).limit(1000),
      supabase.from('approval_requests').select('id', { count: 'exact', head: true })
        .eq('property_id', propertyId).eq('status', 'PENDING').gt('expires_at', new Date().toISOString()),
      supabase.from('work_orders').select('id', { count: 'exact', head: true })
        .eq('property_id', propertyId).in('status', ['PENDING_CONFIRMATION', 'SCHEDULED', 'IN_PROGRESS']),
    ])
    for (const result of [rooms, tenants, complaints, approvals, workOrders]) {
      if (result.error) throw result.error
    }

    const all = complaints.data ?? []
    const active = all.filter((c) => !['RESOLVED', 'REJECTED', 'DUPLICATE'].includes(c.status))

    // Urgensi dari AI ada di agent_runs.result, koreksi owner di final_urgency
    const runs = await supabase.from('agent_runs').select('complaint_id, result')
      .in('complaint_id', active.map((c) => c.id)).not('result', 'is', null).order('created_at')
    if (runs.error) throw runs.error
    const ai = new Map(runs.data.map((r) => [r.complaint_id, (r.result as { urgency?: string }).urgency]))

    const resolved = all.filter((c) => c.status === 'RESOLVED' && c.updated_at >= since)
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))

    const activity: Record<string, number> = {}
    for (const c of all.filter((c) => c.created_at >= since)) {
      const category = c.final_category ?? c.tenant_category
      activity[category] = (activity[category] ?? 0) + 1
    }

    // null = occupancy belum diisi, UI menyembunyikannya
    const configured = (rooms.data ?? []).some((r) => r.occupancy_status)
    const countRooms = (status: string) =>
      configured ? (rooms.data ?? []).filter((r) => r.occupancy_status === status).length : null

    return ok({
      totalRooms: rooms.data?.length ?? 0,
      occupied: countRooms('OCCUPIED'),
      available: countRooms('AVAILABLE'),
      totalTenants: tenants.count ?? 0,
      activeComplaints: active.length,
      urgentComplaints: active.filter((c) => ['HIGH', 'EMERGENCY'].includes(c.final_urgency ?? ai.get(c.id) ?? '')).length,
      awaitingConfirmation: active.filter((c) => c.status === 'AWAITING_CONFIRMATION').length,
      pendingApprovals: approvals.count ?? 0,
      activeWorkOrders: workOrders.count ?? 0,
      recentResolved: resolved.slice(0, 5).map((c) => ({
        id: c.id, code: c.code, title: c.title, room: c.room, resolvedAt: c.updated_at,
      })),
      activity: Object.entries(activity).map(([category, count]) => ({ category, count })),
    })
  } catch (error) {
    return fail(error)
  }
}