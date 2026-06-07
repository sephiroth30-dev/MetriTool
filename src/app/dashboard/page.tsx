'use client'
import { useQuery } from '@tanstack/react-query'
import { KPICard } from '@/components/KPICard'
import { formatKPI, computeDelta } from '@/modules/metrics/kpi'
import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import Link from 'next/link'

const PRESETS = [
  { label: 'Últimos 7 días', days: 7 },
  { label: 'Últimos 30 días', days: 30 },
  { label: 'Últimos 90 días', days: 90 },
]

function getDateRange(days: number) {
  const to = new Date()
  const from = new Date()
  from.setDate(from.getDate() - days)
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  }
}

export default function DashboardPage() {
  const [preset, setPreset] = useState(30)
  const { from, to } = getDateRange(preset)

  const { data: kpiData, isLoading: kpiLoading } = useQuery({
    queryKey: ['metrics', 'totals', from, to],
    queryFn: async () => {
      const res = await fetch(`/api/metrics?from=${from}&to=${to}&type=totals`)
      return res.json()
    },
  })

  const { data: clientsData } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => {
      const res = await fetch('/api/clients')
      return res.json()
    },
  })

  const { data: dailyData } = useQuery({
    queryKey: ['metrics', 'daily', from, to],
    queryFn: async () => {
      const res = await fetch(`/api/metrics?from=${from}&to=${to}&type=daily`)
      return res.json()
    },
  })

  const kpis = kpiData?.kpis
  const firstCurrency = kpis ? Object.keys(kpis)[0] : null
  const current = firstCurrency ? kpis[firstCurrency].current : null
  const previous = firstCurrency ? kpis[firstCurrency].previous : null

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Dashboard global</h1>
        <div className="flex gap-2">
          {PRESETS.map(p => (
            <button
              key={p.days}
              onClick={() => setPreset(p.days)}
              className={`text-xs px-3 py-1.5 rounded-md transition ${preset === p.days ? 'bg-white text-zinc-900' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {kpiLoading ? (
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
          <KPICard label="CPM" value={formatKPI(current.cpm, 'currency', firstCurrency ?? 'COP')} delta={computeDelta(current.cpm, previous?.cpc ?? null)} />
        </div>
      ) : (
        <div className="bg-zinc-900 rounded-xl p-8 border border-zinc-800 text-center">
          <p className="text-zinc-400">No hay datos para este período.</p>
          <p className="text-sm text-zinc-600 mt-1">Conecta una plataforma publicitaria y sincroniza para ver métricas.</p>
        </div>
      )}

      {dailyData?.series && dailyData.series.length > 0 && (
        <div className="bg-zinc-900 rounded-xl p-6 border border-zinc-800">
          <h2 className="text-sm font-medium mb-4">Inversión y resultados diarios</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={dailyData.series}>
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: '#71717a' }} />
              <Tooltip contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="spend" name="Inversión" fill="#6366f1" radius={[2, 2, 0, 0]} />
              <Bar dataKey="results" name="Resultados" fill="#10b981" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {clientsData?.clients && clientsData.clients.length > 0 && (
        <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-medium">Clientes</h2>
          </div>
          <div className="divide-y divide-zinc-800">
            {clientsData.clients.map((client: { id: string; name: string; slug: string; accounts: Array<{ platform: string }> }) => (
              <Link key={client.id} href={`/dashboard/${client.slug}`} className="flex items-center justify-between px-6 py-4 hover:bg-zinc-800/50 transition">
                <div>
                  <p className="text-sm font-medium text-white">{client.name}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {client.accounts.map((a) => a.platform).filter((v, i, arr) => arr.indexOf(v) === i).join(' · ')}
                  </p>
                </div>
                <span className="text-xs text-zinc-600">→</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
