import { prisma } from '@/lib/prisma'
import { RawTotals } from './kpi'
function toNum(d: { toString(): string } | null | undefined): number {
  return d ? Number(d) : 0
}

export async function getMetricTotals(params: {
  from: Date
  to: Date
  clientId?: string
  accountId?: string
  platform?: 'META' | 'TIKTOK' | 'GOOGLE'
}): Promise<Record<string, RawTotals>> {
  const { from, to, clientId, accountId, platform } = params

  const rows = await prisma.metricDaily.findMany({
    where: {
      date: { gte: from, lte: to },
      account: {
        ...(clientId ? { clientId } : {}),
        ...(accountId ? { id: accountId } : {}),
        ...(platform ? { platform } : {}),
      },
    },
    select: {
      spend: true,
      currency: true,
      impressions: true,
      clicks: true,
      results: true,
      revenue: true,
      reach: true,
      frequency: true,
    },
  })

  // Group by currency
  const byCurrency: Record<string, RawTotals> = {}
  for (const row of rows) {
    const cur = row.currency
    if (!byCurrency[cur]) {
      byCurrency[cur] = { spend: 0, impressions: 0, clicks: 0, results: 0, revenue: null, reach: null, frequency: null }
    }
    const g = byCurrency[cur]
    g.spend += toNum(row.spend)
    g.impressions += Number(row.impressions)
    g.clicks += Number(row.clicks)
    g.results += Number(row.results)
    if (row.revenue) g.revenue = (g.revenue ?? 0) + toNum(row.revenue)
    if (row.reach) g.reach = (g.reach ?? 0) + Number(row.reach)
    if (row.frequency) g.frequency = row.frequency ? Number(row.frequency) : g.frequency
  }
  return byCurrency
}

export async function getDailyMetricSeries(params: {
  from: Date
  to: Date
  clientId?: string
  platform?: 'META' | 'TIKTOK' | 'GOOGLE'
}): Promise<Array<{ date: string; spend: number; results: number; impressions: number; clicks: number; currency: string }>> {
  const { from, to, clientId, platform } = params

  const rows = await prisma.metricDaily.findMany({
    where: {
      date: { gte: from, lte: to },
      account: {
        ...(clientId ? { clientId } : {}),
        ...(platform ? { platform } : {}),
      },
    },
    select: {
      date: true,
      spend: true,
      results: true,
      impressions: true,
      clicks: true,
      currency: true,
    },
    orderBy: { date: 'asc' },
  })

  // Aggregate by date+currency
  const map = new Map<string, { date: string; spend: number; results: number; impressions: number; clicks: number; currency: string }>()
  for (const row of rows) {
    const key = `${row.date.toISOString().slice(0, 10)}_${row.currency}`
    const existing = map.get(key) ?? { date: row.date.toISOString().slice(0, 10), spend: 0, results: 0, impressions: 0, clicks: 0, currency: row.currency }
    existing.spend += toNum(row.spend)
    existing.results += Number(row.results)
    existing.impressions += Number(row.impressions)
    existing.clicks += Number(row.clicks)
    map.set(key, existing)
  }
  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
}

export async function getMonthlyMetricSeries(params: {
  clientId?: string
  platform?: 'META' | 'TIKTOK' | 'GOOGLE'
  months?: number
}): Promise<Array<{ month: string; spend: number; results: number; impressions: number; clicks: number; revenue: number | null; currency: string }>> {
  const { clientId, platform, months = 12 } = params
  const from = new Date()
  from.setMonth(from.getMonth() - months)
  from.setDate(1)

  const rows = await prisma.metricDaily.findMany({
    where: {
      date: { gte: from },
      account: {
        ...(clientId ? { clientId } : {}),
        ...(platform ? { platform } : {}),
      },
    },
    select: {
      date: true,
      spend: true,
      results: true,
      impressions: true,
      clicks: true,
      revenue: true,
      currency: true,
    },
  })

  const map = new Map<string, { month: string; spend: number; results: number; impressions: number; clicks: number; revenue: number | null; currency: string }>()
  for (const row of rows) {
    const month = row.date.toISOString().slice(0, 7)
    const key = `${month}_${row.currency}`
    const existing = map.get(key) ?? { month, spend: 0, results: 0, impressions: 0, clicks: 0, revenue: null, currency: row.currency }
    existing.spend += toNum(row.spend)
    existing.results += Number(row.results)
    existing.impressions += Number(row.impressions)
    existing.clicks += Number(row.clicks)
    if (row.revenue) existing.revenue = (existing.revenue ?? 0) + toNum(row.revenue)
    map.set(key, existing)
  }
  return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month))
}
