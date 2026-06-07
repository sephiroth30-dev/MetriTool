import { prisma } from '@/lib/prisma'
import { Insight } from './types'
import { cplRising } from './rules/cplRising'
import { ctrDrop } from './rules/ctrDrop'
import { creativeExhaustion } from './rules/creativeExhaustion'
import { cpmSurge } from './rules/cpmSurge'
import { zeroResults } from './rules/zeroResults'
import { roasBelow } from './rules/roasBelow'
import { MetricDaily } from '@prisma/client'

type Rule = (r: MetricDaily[], p: MetricDaily[], id: string, name: string) => Insight | null

const RULES: Rule[] = [cplRising, ctrDrop, creativeExhaustion, cpmSurge, zeroResults, roasBelow]

export async function generateInsights(clientId: string): Promise<Insight[]> {
  const now = new Date()
  const recent7End = new Date(now)
  const recent7Start = new Date(now)
  recent7Start.setDate(recent7Start.getDate() - 7)
  const prev7End = new Date(recent7Start)
  const prev7Start = new Date(recent7Start)
  prev7Start.setDate(prev7Start.getDate() - 7)

  const accounts = await prisma.adAccount.findMany({
    where: { clientId },
    select: { id: true, name: true },
  })

  const insights: Insight[] = []

  for (const account of accounts) {
    const recent7 = await prisma.metricDaily.findMany({
      where: { accountId: account.id, date: { gte: recent7Start, lte: recent7End } },
    })
    const prev7 = await prisma.metricDaily.findMany({
      where: { accountId: account.id, date: { gte: prev7Start, lte: prev7End } },
    })

    for (const rule of RULES) {
      const insight = rule(recent7, prev7, account.id, account.name)
      if (insight) insights.push(insight)
    }
  }

  // Sort: critical first, then warning, then positive
  const order = { critical: 0, warning: 1, positive: 2 }
  return insights.sort((a, b) => order[a.severity] - order[b.severity])
}
