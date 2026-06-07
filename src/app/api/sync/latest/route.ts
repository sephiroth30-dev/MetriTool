import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const latest = await prisma.syncRun.findFirst({
    orderBy: { startedAt: 'desc' },
    select: { id: true, status: true, startedAt: true, finishedAt: true, detailsJson: true },
  })
  return NextResponse.json({ syncRun: latest })
}
