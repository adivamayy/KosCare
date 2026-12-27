import { z } from 'zod'
import { ApiError, fail, ok } from '@/lib/api'
import { requireRole } from '@/lib/auth'

const LABEL: Record<string, string> = {
  AC: 'service AC', ELECTRICAL: 'tukang listrik', PLUMBING: 'tukang ledeng', BUILDING_FURNITURE: 'tukang bangunan',
  CLEANLINESS: 'jasa kebersihan', INTERNET: 'teknisi internet', OTHER: 'tukang serabutan',
}

export async function GET(request: Request) {
  try {
    const { supabase, propertyId } = await requireRole('owner')
    const id = z.uuid().safeParse(new URL(request.url).searchParams.get('complaintId'))
    if (!id.success) throw new ApiError(400, 'VALIDATION_ERROR', 'complaintId wajib')

    const [complaint, property] = await Promise.all([
      supabase.from('complaints').select('tenant_category, final_category').eq('id', id.data).maybeSingle(),
      supabase.from('properties').select('address').eq('id', propertyId).single(),
    ])
    if (!complaint.data) throw new ApiError(404, 'NOT_FOUND', 'Keluhan tidak ditemukan')
    if (property.error) throw property.error

    const category = complaint.data.final_category ?? complaint.data.tenant_category
    const query = encodeURIComponent(`${LABEL[category]} ${property.data.address}`)
    return ok({ candidates: [], fallbackUrl: `https://www.google.com/maps/search/?api=1&query=${query}` })
  } catch (error) {
    return fail(error)
  }
}
