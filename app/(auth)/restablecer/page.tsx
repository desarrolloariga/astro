import { redirect } from 'next/navigation'
import { haySesion } from '@/lib/contexto'
import { cambiarContrasena } from '../acciones'

export const metadata = { title: 'Nueva contraseña — ASTRO' }

const campo = 'rounded-lg border border-input bg-background px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/25'

export default async function RestablecerPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  if (!(await haySesion())) redirect('/recuperar')
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <h1 className="text-lg font-bold tracking-tight">Crea tu contraseña nueva</h1>
      {error && <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</p>}
      <form action={cambiarContrasena} className="mt-5 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Contraseña nueva
          <input type="password" name="contrasena" required minLength={8} autoComplete="new-password" className={campo} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Escríbela otra vez
          <input type="password" name="confirmar" required minLength={8} autoComplete="new-password" className={campo} />
        </label>
        <button type="submit" className="mt-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">Guardar y entrar</button>
      </form>
    </div>
  )
}
