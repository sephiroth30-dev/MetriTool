'use client'
import { useQuery } from '@tanstack/react-query'
import { KPICard } from '@/components/KPICard'
import { InsightsPanel } from '@/components/InsightsPanel'
import { MonthlyTable } from '@/components/MonthlyTable'
import { formatKPI, computeDelta } from '@/modules/metrics/kpi'
import { useState, use } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'

function getDateRange(days: number) {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days)
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) }
}

const PRESETS = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
]

export default function ClientDashboardPage({ params }: { params: Promise<{ clientSlug: string }> }) {
  const { clientSlug } = use(params)
  const [preset, setPreset] = useState(30)
  const { from, to } = getDateRange(preset)

  const { data: clientsData } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => { const res = await fetch('/api/clients'); return res.json() },
  })
  const client = clientsData?.clients?.find((c: { slug: string; id: string; name: string }) => c.slug === clientSlug)

  const { data: kpiData, isLoading } = useQuery({
    queryKey: ['metrics', 'totals', from, to, client?.id],
    enabled: !!client?.id,
    queryFn: async () => {
      const res = await fetch(`/api/metrics?from=${from}&to=${to}&clientId=${client.id}&type=totals`)
      return res.json()
    },
  })

  const { data: dailyData } = useQuery({
    queryKey: ['metrics', 'daily', from, to, client?.id],
    enabled: !!client?.id,
    queryFn: async () => {
      const res = await fetch(`/api/metrics?from=${from}&to=${to}&clientId=${client.id}&type=daily`)
      return res.json()
    },
  })

  const kpis = kpiData?.kpis
  const firstCurrency = kpis ? Object.keys(kpis)[0] : null
  const current = firstCurrency ? kpis[firstCurrency].current : null
  const previous = firstCurrency ? kpis[firstCurrency].previous : null

  if (!client) return (
    <div className="max-w-7xl mx-auto">
      <div className="h-8 w-40 bg-zinc-900 rounded animate-pulse" />
    </div>
  )

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">{client.name}</h1>
          <p className="text-sm text-zinc-500">Dashboard de pauta</p>
        </div>
        <div className="flex gap-2">
          {PRESETS.map(p => (
            <button key={p.days} onClick={() => setPreset(p.days)}
              className={`text-xs px-3 py-1.5 rounded-md transition ${preset === p.days ? 'bg-white text-zinc-900' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="h-24 bg-zinc-900 rounded-xl animate-pulse" />)}
        </div>
      ) : current ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPICard label="Inversión" value={formatKPI(current.spend, 'currency', firstCurrency ?? 'COP')} delta={computeDelta(current.spend, previous?.spend ?? null)} />
          <KPICard label="Impresiones" value={formatKPI(current.impressions, 'number')} delta={computeDelta(current.impressions, previous?.impressions ?? null)} />
          <KPICard label="Clics" value={formatKPI(current.clicks, 'number')} delta={computeDelta(current.clicks, previous?.clicks ?? null)} />
          <KPICard label="Resultados" value={formatKPI(current.results, 'number')} delta={computeDelta(current.results, previous?.results ?? null)} />
          <KPICard label="CPL" value={formatKPI(current.cpl, 'currency', firstCurrency ?? 'COP')} delta={computeDelta(current.cpl, previous?.cpl ?? null)} />
          <KPICard label="CPC" value={formatKPI(current.cpc, 'currency', firstCurrency ?? 'COP')} delta={computeDelta(current.cpc, previous?.cpc ?? null)} />
          <KPICard label="CTR" value={formatKPI(current.ctr, 'percent')} delta={computeDelta(current.ctr, previous?.ctr ?? null)} />
          <KPICard label="CPM" value={formatKPI(current.cpm, 'currency', firstCurrency ?? 'COP')} delta={computeDelta(current.cpm, previous?.cpm ?? null)} />
        </div>
      ) : (
        <div className="bg-zinc-900 rounded-xl p-8 border border-zinc-800 text-center">
          <p className="text-zinc-400">Sin datos para este período.</p>
        </div>
      )}

      {dailyData?.series && dailyData.series.length > 0 && (
        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h2 className="text-sm font-medium mb-4">Tendencia</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={dailyData.series}>
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: '#71717a' }} />
              <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="spend" name="Inversión" stroke="#6366f1" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="results" name="Resultados" stroke="#10b981" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h2 className="text-sm font-medium mb-4">Oportunidades detectadas</h2>
          <InsightsPanel clientId={client.id} />
        </div>
        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h2 className="text-sm font-medium mb-4">Histórico mensual</h2>
          <MonthlyTable clientId={client.id} />
        </div>
      </div>
    </div>
  )
}
