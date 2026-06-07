import { Insight } from '../types'
import { MetricDaily } from '@prisma/client'

const SPEND_THRESHOLD = 10000 // COP or equivalent

export function zeroResults(
  recent7: MetricDaily[],
  _prev7: MetricDaily[],
  accountId: string,
  accountName: string
): Insight | null {
  const spend = recent7.reduce((s, r) => s + Number(r.spend), 0)
  const results = recent7.reduce((s, r) => s + r.results, 0)

  if (spend > SPEND_THRESHOLD && results === 0) {
    return {
      severity: 'critical',
      title: 'Sin resultados con gasto',
      metric: 'Resultados',
      currentValue: 0,
      referenceValue: spend,
      recommendation: `Gastaste ${spend.toFixed(0)} en ${accountName} sin un solo resultado esta semana. Pausa o reestructura ya.`,
      accountId,
      accountName,
    }
  }
  return null
}
