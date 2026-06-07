import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const connections = await prisma.connection.findMany({
    select: { id: true, platform: true, status: true, expiresAt: true, lastCheckedAt: true, createdAt: true },
    orderBy: { platform: 'asc' },
  })
  return NextResponse.json({ connections })
}
