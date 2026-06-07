import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { SyncButton } from '@/components/SyncButton'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="border-b border-zinc-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="text-sm font-semibold text-white">MetriTool</span>
          <nav className="flex gap-4">
            <Link href="/dashboard" className="text-sm text-zinc-400 hover:text-white transition">
              Dashboard
            </Link>
            <Link href="/settings/connections" className="text-sm text-zinc-400 hover:text-white transition">
              Conexiones
            </Link>
            <Link href="/settings/clients" className="text-sm text-zinc-400 hover:text-white transition">
              Clientes
            </Link>
          </nav>
        </div>
        <SyncButton />
      </header>
      <main className="p-6">{children}</main>
    </div>
  )
}
