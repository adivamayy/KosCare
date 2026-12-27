import { fail, ok } from '@/lib/api'
import { requireUser } from '@/lib/auth'

export async function GET() {
  try {
    const { userId, role, fullName, mustChangePassword } = await requireUser({ allowPasswordChange: true })
    return ok({ id: userId, role, fullName, mustChangePassword })
  } catch (error) {
    return fail(error)
  }
}
