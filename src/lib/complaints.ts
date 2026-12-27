export const BUCKET = 'complaint-photos'
export const CATEGORIES = ['AC', 'ELECTRICAL', 'PLUMBING', 'BUILDING_FURNITURE', 'CLEANLINESS', 'INTERNET', 'OTHER'] as const
export const URGENCIES = ['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY'] as const
export const STATUSES = ['SUBMITTED', 'TRIAGED', 'AWAITING_APPROVAL', 'IN_PROGRESS', 'AWAITING_CONFIRMATION', 'RESOLVED', 'DUPLICATE', 'REJECTED'] as const
export const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const

export const COLUMNS = 'id, code, title, description, area_label, tenant_category, final_category, final_urgency, safety_flag, status, room_id, created_at, updated_at, rooms(number)'

/** snake_case database -> camelCase API */
export function toApi(row: object) {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase()), v]),
  )
}

/** Cek isi file, bukan cuma ekstensinya. */
export function detectMime(bytes: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
  return null
}
