'use client'
import { useState, useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'

interface SyncRun {
  id: string
  status: string
  startedAt: string
  finishedAt: string | null
}

export function SyncButton() {
  const [syncing, setSyncing] = useState(false)
  const [latest, setLatest] = useState<SyncRun | null>(null)
  const [error, setError] = useState('')
  const queryClient = useQueryClient()

  const fetchLatest = useCallback(async () => {
    const res = await fetch('/api/sync/latest')
    const data = await res.json()
    if (data.syncRun) setLatest(data.syncRun)
    return data.syncRun as SyncRun | null
  }, [])

  useEffect(() => { fetchLatest() }, [fetchLatest])

  useEffect(() => {
    if (!syncing) return
    const interval = setInterval(async () => {
      const run = await fetchLatest()
      if (run && run.status !== 'RUNNING') {
        setSyncing(false)
        clearInterval(interval)
        queryClient.invalidateQueries()
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [syncing, fetchLatest, queryClient])

  async function handleSync() {
    setSyncing(true)
    setError('')
    const res = await fetch('/api/sync', { method: 'POST' })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error?.message ?? 'Error al sincronizar')
      setSyncing(false)
    }
  }

  function formatTime(iso: string) {
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'hace un momento'
    if (mins < 60) return `hace ${mins} min`
    return `hace ${Math.floor(mins / 60)}h`
  }

  return (
    <div className="flex items-center gap-3">
      {latest?.finishedAt && (
        <span className="text-xs text-zinc-500">
          Última actualización: {formatTime(latest.finishedAt)}
          {latest.status === 'PARTIAL' && ' (parcial)'}
        </span>
      )}
      {error && <span className="text-xs text-red-400">{error}</span>}
      <button
        onClick={handleSync}
        disabled={syncing}
        className="text-sm bg-zinc-800 hover:bg-zinc-700 text-white rounded-md px-3 py-1.5 transition disabled:opacity-50 flex items-center gap-2"
      >
        {syncing ? (
          <>
            <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Sincronizando...
          </>
        ) : (
          'Actualizar datos'
        )}
      </button>
    </div>
  )
}
