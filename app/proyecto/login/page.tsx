import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Store } from 'lucide-react'
import { obtenerSesionProyecto } from '@/lib/proyecto-servidor'
import { iniciarSesionProyecto } from '../acciones'

export const metadata = { title: 'Iniciar desde un proyecto — ASTRO' }

const campo = 'rounded-lg border border-input bg-background px-3 py-2.5 text-base focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground/15'

export default async function LoginProyectoPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  if (await obtenerSesionProyecto()) redirect('/proyecto')
  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-foreground text-background"><Store className="h-7 w-7" /></span>
          <h1 className="text-2xl font-bold tracking-tight">Portal de proyectos</h1>
          <p className="text-sm text-muted-foreground">Entra con la cuenta de tu proyecto para ver tus piezas, catálogos y ventas.</p>
        </div>
        <form action={iniciarSesionProyecto} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</p>}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Correo electrónico
            <input type="email" name="correo" required autoComplete="email" className={campo} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Contraseña
            <input type="password" name="contrasena" required autoComplete="current-password" className={campo} />
          </label>
          <button type="submit" className="rounded-lg bg-foreground py-3 text-sm font-semibold text-background hover:opacity-90">Entrar a mi proyecto</button>
          <Link href="/recuperar" className="text-center text-sm font-medium underline underline-offset-4">¿Olvidaste tu contraseña?</Link>
        </form>
        <Link href="/login" className="mt-6 flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Iniciar sesión en ASTRO</Link>
      </div>
    </main>
  )
}
