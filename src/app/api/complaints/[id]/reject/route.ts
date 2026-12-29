import { closeComplaint } from '@/lib/close-complaint'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return closeComplaint(request, params, 'reject')
}