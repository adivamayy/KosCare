import { ApiError } from './api'
import { createUserClient } from './supabase/server'

export type Role = 'owner' | 'tenant'

export async function requireUser({ allowPasswordChange = false } = {}) {
  const supabase = await createUserClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new ApiError(401, 'UNAUTHENTICATED', 'Silakan login')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role, full_name, is_active, must_change_password')
    .eq('id', user.id)
    .single()
  if (error || !profile?.is_active) throw new ApiError(403, 'FORBIDDEN', 'Akun tidak aktif')
  if (profile.must_change_password && !allowPasswordChange) {
    throw new ApiError(403, 'FORBIDDEN', 'Ganti password terlebih dahulu')
  }

  return {
    supabase,
    userId: user.id,
    role: profile.role as Role,
    fullName: profile.full_name as string,
    mustChangePassword: profile.must_change_password as boolean,
  }
}

/** Pakai di setiap route handler. propertyId selalu dari database, bukan dari request. */
export async function requireRole(role: Role) {
  const ctx = await requireUser()
  if (ctx.role !== role) throw new ApiError(403, 'FORBIDDEN', 'Tidak punya akses')

  const query = role === 'owner'
    ? ctx.supabase.from('properties').select('property_id:id').eq('owner_id', ctx.userId)
    : ctx.supabase.from('tenants').select('property_id').eq('profile_id', ctx.userId).eq('status', 'ACTIVE')
  const { data, error } = await query.limit(1).maybeSingle()
  if (error) throw error
  if (!data) throw new ApiError(403, 'FORBIDDEN', 'Belum terhubung ke properti')

  return { ...ctx, propertyId: data.property_id as string }
}
