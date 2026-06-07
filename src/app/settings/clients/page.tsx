'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

interface Client {
  id: string
  name: string
  slug: string
  accounts: Array<{ id: string; platform: string; name: string; currency: string; clientId: string | null }>
}

interface Account {
  id: string
  platform: string
  name: string
  currency: string
  clientId: string | null
}

export default function ClientsPage() {
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [error, setError] = useState('')

  const { data: clientsData } = useQuery({
    queryKey: ['clients'],
    queryFn: async () => { const res = await fetch('/api/clients'); return res.json() },
  })

  const { data: accountsData } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => { const res = await fetch('/api/accounts'); return res.json() },
  })

  const createClient = useMutation({
    mutationFn: async (data: { name: string; slug: string }) => {
      const res = await fetch('/api/clients', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error?.message) }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['clients'] }); setNewName(''); setNewSlug('') },
    onError: (e: Error) => setError(e.message),
  })

  const assignAccount = useMutation({
    mutationFn: async ({ id, clientId }: { id: string; clientId: string | null }) => {
      const res = await fetch('/api/accounts', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, clientId }) })
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['clients'] }); qc.invalidateQueries({ queryKey: ['accounts'] }) },
  })

  const unassignedAccounts = accountsData?.accounts?.filter((a: Account) => !a.clientId) ?? []
  const clients: Client[] = clientsData?.clients ?? []

  return (
    <div className="max-w-3xl mx-auto space-y-6 p-6">
      <h1 className="text-lg font-semibold">Clientes</h1>

      <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800 space-y-3">
        <h2 className="text-sm font-medium">Nuevo cliente</h2>
        <div className="grid grid-cols-2 gap-3">
          <input value={newName} onChange={e => { setNewName(e.target.value); setNewSlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')) }}
            placeholder="Nombre del cliente" className="bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-zinc-600" />
          <input value={newSlug} onChange={e => setNewSlug(e.target.value)} placeholder="slug-del-cliente"
            className="bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-zinc-600" />
        </div>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <button onClick={() => createClient.mutate({ name: newName, slug: newSlug })} disabled={!newName || !newSlug}
          className="text-sm bg-white text-zinc-900 rounded-md px-3 py-1.5 font-medium disabled:opacity-50">
          Crear cliente
        </button>
      </div>

      {unassignedAccounts.length > 0 && (
        <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
          <h2 className="text-sm font-medium mb-3">Cuentas sin asignar</h2>
          <div className="space-y-2">
            {unassignedAccounts.map((acc: Account) => (
              <div key={acc.id} className="flex items-center justify-between">
                <div>
                  <span className="text-sm text-white">{acc.name}</span>
                  <span className="ml-2 text-xs text-zinc-500">{acc.platform} · {acc.currency}</span>
                </div>
                <select onChange={e => assignAccount.mutate({ id: acc.id, clientId: e.target.value || null })}
                  className="bg-zinc-800 border border-zinc-700 rounded text-xs text-white px-2 py-1 focus:outline-none" defaultValue="">
                  <option value="">Asignar a...</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {clients.map(client => (
          <div key={client.id} className="bg-zinc-900 rounded-xl p-5 border border-zinc-800">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-medium">{client.name}</p>
                <p className="text-xs text-zinc-500">/{client.slug}</p>
              </div>
            </div>
            {client.accounts.length > 0 ? (
              <div className="space-y-1">
                {client.accounts.map(acc => (
                  <div key={acc.id} className="flex items-center justify-between">
                    <span className="text-xs text-zinc-400">{acc.name} · {acc.platform}</span>
                    <button onClick={() => assignAccount.mutate({ id: acc.id, clientId: null })}
                      className="text-xs text-zinc-600 hover:text-red-400 transition">Desasignar</button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-600">Sin cuentas asignadas</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
