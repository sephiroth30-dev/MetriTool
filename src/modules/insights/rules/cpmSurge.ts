import { Insight } from '../types'
import { MetricDaily } from '@prisma/client'

const THRESHOLD = 0.25

export function cpmSurge(
  recent7: MetricDaily[],
  prev7: MetricDaily[],
  accountId: string,
  accountName: string
): Insight | null {
  const recentSpend = recent7.reduce((s, r) => s + Number(r.spend), 0)
  const recentImpr = recent7.reduce((s, r) => s + r.impressions, 0)
  const prevSpend = prev7.reduce((s, r) => s + Number(r.spend), 0)
  const prevImpr = prev7.reduce((s, r) => s + r.impressions, 0)

  if (recentImpr === 0 || prevImpr === 0) return null
  const currentCPM = (recentSpend / recentImpr) * 1000
  const prevCPM = (prevSpend / prevImpr) * 1000

  if (currentCPM > prevCPM * (1 + THRESHOLD)) {
    const pct = (((currentCPM - prevCPM) / prevCPM) * 100).toFixed(0)
    return {
      severity: 'warning',
      title: 'CPM disparado',
      metric: 'CPM',
      currentValue: currentCPM,
      referenceValue: prevCPM,
      recommendation: `El CPM subió ${pct}% en ${accountName}. Competencia/subasta más cara o audiencia muy estrecha.`,
      accountId,
      accountName,
    }
  }
  return null
}
