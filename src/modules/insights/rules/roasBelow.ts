import { Insight } from '../types'
import { MetricDaily } from '@prisma/client'

export function roasBelow(
  recent7: MetricDaily[],
  _prev7: MetricDaily[],
  accountId: string,
  accountName: string
): Insight | null {
  const spend = recent7.reduce((s, r) => s + Number(r.spend), 0)
  const revenue = recent7.reduce((s, r) => s + (r.revenue ? Number(r.revenue) : 0), 0)
  const hasRevenue = recent7.some(r => r.revenue !== null)

  if (!hasRevenue || spend === 0) return null
  const roas = revenue / spend

  if (roas < 1) {
    return {
      severity: 'critical',
      title: 'ROAS bajo umbral',
      metric: 'ROAS',
      currentValue: roas,
      referenceValue: 1,
      recommendation: `Estás perdiendo dinero en ${accountName}: por cada $1 invertido recuperas $${roas.toFixed(2)}.`,
      accountId,
      accountName,
    }
  }
  return null
}
