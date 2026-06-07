'use client'
import { useQuery } from '@tanstack/react-query'
import { Insight } from '@/modules/insights/types'

const SEVERITY_CONFIG = {
  critical: { icon: '🔴', bg: 'bg-red-950/40 border-red-900/50', label: 'Crítico' },
  warning: { icon: '🟡', bg: 'bg-yellow-950/40 border-yellow-900/50', label: 'Atención' },
  positive: { icon: '🟢', bg: 'bg-green-950/40 border-green-900/50', label: 'Positivo' },
}

export function InsightsPanel({ clientId }: { clientId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['insights', clientId],
    queryFn: async () => {
      const res = await fetch(`/api/insights?clientId=${clientId}`)
      const data = await res.json()
      return data.insights as Insight[]
    },
  })

  if (isLoading) return (
    <div className="space-y-2">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="h-16 bg-zinc-900 rounded-xl animate-pulse" />
      ))}
    </div>
  )

  if (!data || data.length === 0) return (
    <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800 text-center">
      <p className="text-zinc-500 text-sm">Sin alertas activas. Todo parece estar bien.</p>
    </div>
  )

  return (
    <div className="space-y-2">
      {data.map((insight, i) => {
        const config = SEVERITY_CONFIG[insight.severity]
        return (
          <div key={i} className={`rounded-xl p-4 border ${config.bg}`}>
            <div className="flex items-start gap-3">
              <span>{config.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">{insight.title}</span>
                  <span className="text-xs text-zinc-500">{insight.accountName}</span>
                </div>
                <p className="text-sm text-zinc-300 mt-0.5">{insight.recommendation}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
