import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z } from 'zod'

export async function GET() {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const accounts = await prisma.adAccount.findMany({
    select: { id: true, platform: true, externalId: true, name: true, currency: true, clientId: true },
    orderBy: { name: 'asc' },
  })
  return NextResponse.json({ accounts })
}

export async function PATCH(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const body = await req.json()
  const parsed = z.object({ id: z.string(), clientId: z.string().nullable() }).safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: parsed.error.message } }, { status: 400 })

  const account = await prisma.adAccount.update({
    where: { id: parsed.data.id },
    data: { clientId: parsed.data.clientId },
  })
  return NextResponse.json({ account })
}
