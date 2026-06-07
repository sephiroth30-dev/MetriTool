import { Insight } from '../types'
import { MetricDaily } from '@prisma/client'

const THRESHOLD = 0.20 // 20% increase triggers alert

export function cplRising(
  recent7: MetricDaily[],
  prev7: MetricDaily[],
  accountId: string,
  accountName: string
): Insight | null {
  const recentSpend = recent7.reduce((s, r) => s + Number(r.spend), 0)
  const recentResults = recent7.reduce((s, r) => s + r.results, 0)
  const prevSpend = prev7.reduce((s, r) => s + Number(r.spend), 0)
  const prevResults = prev7.reduce((s, r) => s + r.results, 0)

  if (recentResults === 0 || prevResults === 0) return null
  const currentCPL = recentSpend / recentResults
  const prevCPL = prevSpend / prevResults

  if (currentCPL > prevCPL * (1 + THRESHOLD)) {
    const pct = (((currentCPL - prevCPL) / prevCPL) * 100).toFixed(0)
    return {
      severity: 'critical',
      title: 'CPL en alza',
      metric: 'CPL',
      currentValue: currentCPL,
      referenceValue: prevCPL,
      recommendation: `El costo por resultado subió ${pct}% esta semana en ${accountName}. Revisa puja/segmentación.`,
      accountId,
      accountName,
    }
  }
  return null
}
