import { auth } from '@/auth'
import { getMetricTotals, getDailyMetricSeries, getMonthlyMetricSeries } from '@/modules/metrics/queries'
import { computeKPIs } from '@/modules/metrics/kpi'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const querySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  clientId: z.string().optional(),
  platform: z.enum(['META', 'TIKTOK', 'GOOGLE']).optional(),
  type: z.enum(['totals', 'daily', 'monthly']).default('totals'),
})

export async function GET(req: Request) {
  const session = await auth()
  if (!session) return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const parsed = querySchema.safeParse(Object.fromEntries(searchParams))
  if (!parsed.success) return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: parsed.error.message } }, { status: 400 })

  const { from, to, clientId, platform, type } = parsed.data

  if (type === 'daily') {
    const series = await getDailyMetricSeries({ from: new Date(from), to: new Date(to), clientId, platform })
    return NextResponse.json({ series })
  }

  if (type === 'monthly') {
    const series = await getMonthlyMetricSeries({ clientId, platform })
    return NextResponse.json({ series })
  }

  const [currentTotals, prevTotals] = await Promise.all([
    getMetricTotals({ from: new Date(from), to: new Date(to), clientId, platform }),
    getMetricTotals({
      from: new Date(new Date(from).getTime() - (new Date(to).getTime() - new Date(from).getTime()) - 86400000),
      to: new Date(new Date(from).getTime() - 86400000),
      clientId,
      platform,
    }),
  ])

  const result: Record<string, { current: ReturnType<typeof computeKPIs>; previous: ReturnType<typeof computeKPIs> }> = {}
  for (const currency of Object.keys(currentTotals)) {
    result[currency] = {
      current: computeKPIs(currentTotals[currency]),
      previous: prevTotals[currency] ? computeKPIs(prevTotals[currency]) : computeKPIs({ spend: 0, impressions: 0, clicks: 0, results: 0, revenue: null, reach: null, frequency: null }),
    }
  }
  return NextResponse.json({ kpis: result })
}
