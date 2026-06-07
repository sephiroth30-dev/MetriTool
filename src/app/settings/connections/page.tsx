'use client'
import { useQuery } from '@tanstack/react-query'

interface Connection {
  id: string
  platform: string
  status: string
  expiresAt: string | null
  createdAt: string
}

const PLATFORM_LABELS: Record<string, string> = {
  META: 'Meta Ads',
  TIKTOK: 'TikTok Ads',
  GOOGLE: 'Google Ads',
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  ACTIVE: { label: 'Conectado', color: 'text-green-400' },
  EXPIRING: { label: 'Por expirar', color: 'text-yellow-400' },
  EXPIRED: { label: 'Expirado', color: 'text-red-400' },
  ERROR: { label: 'Error', color: 'text-red-400' },
}

export default function ConnectionsPage() {
  const { data } = useQuery({
    queryKey: ['connections'],
    queryFn: async () => { const res = await fetch('/api/connections'); return res.json() },
  })

  const platforms = ['META', 'TIKTOK', 'GOOGLE']
  const connectionsByPlatform = Object.fromEntries(
    platforms.map(p => [p, data?.connections?.find((c: Connection) => c.platform === p)])
  )

  return (
    <div className="max-w-2xl mx-auto space-y-6 p-6">
      <h1 className="text-lg font-semibold">Conexiones de plataforma</h1>
      <div className="space-y-3">
        {platforms.map(platform => {
          const conn = connectionsByPlatform[platform]
          const status = conn ? STATUS_CONFIG[conn.status] : null
          const isGoogle = platform === 'GOOGLE'

          return (
            <div key={platform} className="bg-zinc-900 rounded-xl p-5 border border-zinc-800 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-white">{PLATFORM_LABELS[platform]}</p>
                  {isGoogle && <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">Próximamente</span>}
                </div>
                {conn ? (
                  <p className={`text-xs mt-0.5 ${status?.color}`}>{status?.label}</p>
                ) : (
                  <p className="text-xs text-zinc-500 mt-0.5">No conectado</p>
                )}
                {conn?.expiresAt && (
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Expira: {new Date(conn.expiresAt).toLocaleDateString('es-CO')}
                  </p>
                )}
                {conn?.status === 'EXPIRING' && (
                  <p className="text-xs text-yellow-400 mt-1">Aviso: Token por expirar — reconecta pronto</p>
                )}
              </div>
              {!isGoogle && (
                <a
                  href={`/api/auth/oauth/${platform.toLowerCase()}`}
                  className="text-sm bg-zinc-800 hover:bg-zinc-700 text-white rounded-md px-3 py-1.5 transition"
                >
                  {conn ? 'Reconectar' : 'Conectar'}
                </a>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
