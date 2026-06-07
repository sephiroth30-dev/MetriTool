import { auth } from '@/auth'
import { generateInsights } from '@/modules/insights/engine'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const clientId = searchParams.get('clientId')
  if (!clientId) return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'clientId required' } }, { status: 400 })

  const insights = await generateInsights(clientId)
  return NextResponse.json({ insights })
}
