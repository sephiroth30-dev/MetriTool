import { describe, it, expect } from 'vitest'
import { computeKPIs, computeDelta } from '../../src/modules/metrics/kpi'

describe('computeKPIs', () => {
  it('computes CPM correctly', () => {
    const kpis = computeKPIs({ spend: 1000, impressions: 50000, clicks: 500, results: 10, revenue: null, reach: null, frequency: null })
    expect(kpis.cpm).toBeCloseTo(20)
  })

  it('returns null for division by zero', () => {
    const kpis = computeKPIs({ spend: 100, impressions: 0, clicks: 0, results: 0, revenue: null, reach: null, frequency: null })
    expect(kpis.cpm).toBeNull()
    expect(kpis.cpl).toBeNull()
    expect(kpis.ctr).toBeNull()
  })

  it('computes ROAS', () => {
    const kpis = computeKPIs({ spend: 100, impressions: 1000, clicks: 50, results: 5, revenue: 300, reach: null, frequency: null })
    expect(kpis.roas).toBeCloseTo(3)
  })
})

describe('computeDelta', () => {
  it('returns null when previous is 0', () => {
    expect(computeDelta(100, 0)).toBeNull()
  })
  it('computes positive delta', () => {
    expect(computeDelta(120, 100)).toBeCloseTo(20)
  })
})
