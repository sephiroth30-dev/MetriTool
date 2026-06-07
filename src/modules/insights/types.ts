export type Severity = 'critical' | 'warning' | 'positive'

export interface Insight {
  severity: Severity
  title: string
  metric: string
  currentValue: number
  referenceValue: number
  recommendation: string
  accountId: string
  accountName: string
}
