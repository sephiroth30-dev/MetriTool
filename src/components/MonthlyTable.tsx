'use client'
import { useQuery } from '@tanstack/react-query'
import { computeKPIs, formatKPI, computeDelta } from '@/modules/metrics/kpi'

interface MonthlyRow {
  month: string
  spend: number
  results: number
  impressions: number
  clicks: number
  revenue: number | null
  currency: string
}

export function MonthlyTable({ clientId, currency = 'COP' }: { clientId?: string; currency?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['metrics', 'monthly', clientId],
    queryFn: async () => {
      const params = new URLSearchParams({ type: 'monthly' })
      if (clientId) params.set('clientId', clientId)
      const res = await fetch(`/api/metrics?${params}`)
      const d = await res.json()
      return d.series as MonthlyRow[]
    },
  })

  const rows = data?.filter(r => r.currency === currency) ?? []

  if (isLoading) return <div className="h-40 bg-zinc-900 rounded-xl animate-pulse" />
  if (rows.length === 0) return <div className="text-sm text-zinc-500 p-4">No hay datos históricos aún.</div>

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-zinc-500 uppercase tracking-wide">
            <th className="text-left pb-3 pr-4">Mes</th>
            <th className="text-right pb-3 px-4">Inversión</th>
            <th className="text-right pb-3 px-4">Resultados</th>
            <th className="text-right pb-3 px-4">CPL</th>
            <th className="text-right pb-3 px-4">CTR</th>
            <th className="text-right pb-3 px-4">CPM</th>
            <th className="text-right pb-3 pl-4">ROAS</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-800">
          {rows.map((row, i) => {
            const toRaw = (r: MonthlyRow) => ({ ...r, reach: null, frequency: null })
            const kpis = computeKPIs(toRaw(row))
            const prev = i > 0 ? computeKPIs(toRaw(rows[i - 1])) : null
            const spendDelta = prev ? computeDelta(kpis.spend, prev.spend) : null
            const cplDelta = prev ? computeDelta(kpis.cpl, prev.cpl) : null

            return (
              <tr key={row.month} className="hover:bg-zinc-900/50">
                <td className="py-3 pr-4 text-zinc-300 font-medium">
                  {new Date(row.month + '-01').toLocaleDateString('es-CO', { month: 'short', year: 'numeric' })}
                </td>
                <td className="py-3 px-4 text-right text-white">
                  {formatKPI(kpis.spend, 'currency', row.currency)}
                  {spendDelta !== null && (
                    <span className={`ml-2 text-xs ${spendDelta > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {spendDelta > 0 ? '+' : ''}{spendDelta.toFixed(0)}%
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-right text-white">{formatKPI(kpis.results, 'number')}</td>
                <td className="py-3 px-4 text-right text-white">
                  {formatKPI(kpis.cpl, 'currency', row.currency)}
                  {cplDelta !== null && (
                    <span className={`ml-2 text-xs ${cplDelta > 0 ? 'text-red-400' : 'text-green-400'}`}>
                      {cplDelta > 0 ? '+' : ''}{cplDelta.toFixed(0)}%
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-right text-white">{formatKPI(kpis.ctr, 'percent')}</td>
                <td className="py-3 px-4 text-right text-white">{formatKPI(kpis.cpm, 'currency', row.currency)}</td>
                <td className="py-3 pl-4 text-right text-white">{formatKPI(kpis.roas, 'ratio')}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
