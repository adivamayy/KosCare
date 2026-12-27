import { createClient } from '@supabase/supabase-js'

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key, SEED_PASSWORD: password } = process.env
if (!url || !key || !password) throw new Error('Isi URL, secret key, dan SEED_PASSWORD di .env.local')

const db = createClient(url, key, { auth: { persistSession: false } })

const check = ({ data, error }) => {
  if (error) throw error
  return data
}

async function createUser(email, role, fullName) {
  const { user } = check(await db.auth.admin.createUser({ email, password, email_confirm: true }))
  check(await db.from('profiles').insert({ id: user.id, role, full_name: fullName, must_change_password: false }))
  return user.id
}

const ownerId = await createUser('owner@example.com', 'owner', 'Owner Demo')
const property = check(await db.from('properties')
  .insert({ owner_id: ownerId, name: 'Kos Demo Melati', address: 'Alamat demo' })
  .select().single())

for (const [number, email, name] of [
  ['B12', 'tenant.b12@example.com', 'Tenant B12'],
  ['B13', 'tenant.b13@example.com', 'Tenant B13'],
]) {
  const room = check(await db.from('rooms')
    .insert({ property_id: property.id, number, occupancy_status: 'OCCUPIED' })
    .select().single())
  const profileId = await createUser(email, 'tenant', name)
  check(await db.from('tenants').insert({
    profile_id: profileId, property_id: property.id, room_id: room.id, start_date: '2026-12-01',
  }))
}

console.log('Seed berhasil')
