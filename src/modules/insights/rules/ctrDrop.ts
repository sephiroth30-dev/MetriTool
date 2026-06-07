import { Insight } from '../types'
import { MetricDaily } from '@prisma/client'

const THRESHOLD = 0.20

export function ctrDrop(
  recent7: MetricDaily[],
  prev7: MetricDaily[],
  accountId: string,
  accountName: string
): Insight | null {
  const recentImpr = recent7.reduce((s, r) => s + r.impressions, 0)
  const recentClicks = recent7.reduce((s, r) => s + r.clicks, 0)
  const prevImpr = prev7.reduce((s, r) => s + r.impressions, 0)
  const prevClicks = prev7.reduce((s, r) => s + r.clicks, 0)

  if (recentImpr === 0 || prevImpr === 0) return null
  const currentCTR = recentClicks / recentImpr
  const prevCTR = prevClicks / prevImpr

  if (currentCTR < prevCTR * (1 - THRESHOLD)) {
    const pct = (((prevCTR - currentCTR) / prevCTR) * 100).toFixed(0)
    return {
      severity: 'warning',
      title: 'Caída de CTR',
      metric: 'CTR',
      currentValue: currentCTR * 100,
      referenceValue: prevCTR * 100,
      recommendation: `El CTR cayó ${pct}% en ${accountName}. Posible desgaste de creativo.`,
      accountId,
      accountName,
    }
  }
  return null
}
