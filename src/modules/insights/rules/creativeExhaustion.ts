import { Insight } from '../types'
import { MetricDaily } from '@prisma/client'

const FREQ_THRESHOLD = 3.0
const CTR_DROP_THRESHOLD = 0.10

export function creativeExhaustion(
  recent7: MetricDaily[],
  prev7: MetricDaily[],
  accountId: string,
  accountName: string
): Insight | null {
  const freqRows = recent7.filter(r => r.frequency !== null)
  if (freqRows.length === 0) return null
  const avgFreq = freqRows.reduce((s, r) => s + Number(r.frequency), 0) / freqRows.length

  const recentImpr = recent7.reduce((s, r) => s + r.impressions, 0)
  const recentClicks = recent7.reduce((s, r) => s + r.clicks, 0)
  const prevImpr = prev7.reduce((s, r) => s + r.impressions, 0)
  const prevClicks = prev7.reduce((s, r) => s + r.clicks, 0)

  if (recentImpr === 0 || prevImpr === 0) return null
  const currentCTR = recentClicks / recentImpr
  const prevCTR = prevClicks / prevImpr
  const ctrFalling = currentCTR < prevCTR * (1 - CTR_DROP_THRESHOLD)

  if (avgFreq > FREQ_THRESHOLD && ctrFalling) {
    return {
      severity: 'critical',
      title: 'Fatiga de creativo',
      metric: 'Frecuencia',
      currentValue: avgFreq,
      referenceValue: FREQ_THRESHOLD,
      recommendation: `Frecuencia en ${accountName} llegó a ${avgFreq.toFixed(1)}. La audiencia está saturada, renueva creativos.`,
      accountId,
      accountName,
    }
  }
  return null
}
