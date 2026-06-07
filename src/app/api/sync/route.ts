import { auth } from '@/auth'
import { runSync } from '@/modules/sync/orchestrator'
import { toApiError } from '@/lib/errors'
import { NextResponse } from 'next/server'

// Rate limit state (in-memory, MVP)
const lastSyncRequest = new Map<string, number>()

export async function POST() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const userId = session.user?.email ?? 'admin'
  const now = Date.now()
  const last = lastSyncRequest.get(userId) ?? 0
  if (now - last < 60_000) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Wait 1 minute between syncs' } }, { status: 429 })
  }
  lastSyncRequest.set(userId, now)

  try {
    const syncRunId = await runSync()
    return NextResponse.json({ syncRunId })
  } catch (err) {
    const apiErr = toApiError(err)
    const statusCode = (err as { statusCode?: number }).statusCode ?? 500
    return NextResponse.json(apiErr, { status: statusCode })
  }
}
