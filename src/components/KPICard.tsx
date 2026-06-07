interface KPICardProps {
  label: string
  value: string
  delta?: number | null
  sublabel?: string
}

export function KPICard({ label, value, delta, sublabel }: KPICardProps) {
  const deltaColor = delta === null || delta === undefined ? 'text-zinc-500'
    : delta > 0 ? 'text-green-400' : delta < 0 ? 'text-red-400' : 'text-zinc-500'

  // For cost metrics (CPL, CPC, CPM), lower is better — invert color
  const costMetrics = ['CPL', 'CPC', 'CPM', 'Costo por']
  const isCostMetric = costMetrics.some(m => label.includes(m))
  const adjustedColor = isCostMetric
    ? (delta !== null && delta !== undefined ? (delta > 0 ? 'text-red-400' : delta < 0 ? 'text-green-400' : 'text-zinc-500') : 'text-zinc-500')
    : deltaColor

  return (
    <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
      <p className="text-xs text-zinc-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-semibold text-white mt-1">{value}</p>
      <div className="flex items-center gap-2 mt-1">
        {delta !== null && delta !== undefined && (
          <span className={`text-xs font-medium ${adjustedColor}`}>
            {delta > 0 ? '+' : ''}{delta.toFixed(1)}%
          </span>
        )}
        {sublabel && <span className="text-xs text-zinc-600">{sublabel}</span>}
      </div>
    </div>
  )
}
