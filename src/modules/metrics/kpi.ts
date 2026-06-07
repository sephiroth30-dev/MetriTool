export interface KPIs {
  spend: number
  impressions: number
  clicks: number
  results: number
  revenue: number | null
  reach: number | null
  cpm: number | null
  cpc: number | null
  cpl: number | null
  ctr: number | null
  roas: number | null
  frequency: number | null
}

export interface RawTotals {
  spend: number
  impressions: number
  clicks: number
  results: number
  revenue: number | null
  reach: number | null
  frequency: number | null
}

export function computeKPIs(totals: RawTotals): KPIs {
  const { spend, impressions, clicks, results, revenue, reach, frequency } = totals
  return {
    spend,
    impressions,
    clicks,
    results,
    revenue,
    reach,
    frequency,
    cpm: impressions > 0 ? (spend / impressions) * 1000 : null,
    cpc: clicks > 0 ? spend / clicks : null,
    cpl: results > 0 ? spend / results : null,
    ctr: impressions > 0 ? (clicks / impressions) * 100 : null,
    roas: revenue !== null && spend > 0 ? revenue / spend : null,
  }
}

export function computeDelta(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null
  return ((current - previous) / previous) * 100
}

export function formatKPI(value: number | null, type: 'currency' | 'percent' | 'number' | 'ratio', currency = 'COP'): string {
  if (value === null) return '—'
  switch (type) {
    case 'currency':
      return new Intl.NumberFormat('es-CO', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
    case 'percent':
      return `${value.toFixed(2)}%`
    case 'ratio':
      return value.toFixed(2) + 'x'
    case 'number':
      return new Intl.NumberFormat('es-CO').format(Math.round(value))
  }
}
