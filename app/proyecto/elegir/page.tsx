import { redirect } from 'next/navigation'
import { Store } from 'lucide-react'
import { accesosProyecto } from '@/lib/proyecto-servidor'
import { opcionesProyecto } from '@/lib/proyecto'
import { cerrarSesionProyecto, elegirProyecto } from '../acciones'

export const metadata = { title: 'Elige un proyecto — ASTRO' }

/** Segundo paso del ingreso para quien tiene acceso a varios proyectos: solo ve los suyos. */
export default async function ElegirProyectoPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, accesos] = await Promise.all([searchParams, accesosProyecto()])
  if (!accesos.length) redirect('/proyecto/login')
  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-foreground text-background"><Store className="h-7 w-7" /></span>
          <h1 className="text-2xl font-bold tracking-tight">¿A qué proyecto quieres entrar?</h1>
          <p className="text-sm text-muted-foreground">Entraste como {accesos[0].usuario.correo}. Después puedes cambiar de proyecto desde el menú.</p>
        </div>
        <form action={elegirProyecto} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</p>}
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Proyecto
            <select name="proyecto" required defaultValue="" className="rounded-lg border border-input bg-background px-3 py-2.5 text-base focus:border-foreground focus:outline-none focus:ring-2 focus:ring-foreground/15">
              <option value="" disabled>Elige un proyecto</option>
              {opcionesProyecto(accesos.map((a) => a.proyecto)).map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
          </label>
          <button type="submit" className="rounded-lg bg-foreground py-3 text-sm font-semibold text-background hover:opacity-90">Entrar al proyecto</button>
        </form>
        <form action={cerrarSesionProyecto} className="mt-6 text-center"><button className="text-sm text-muted-foreground hover:text-foreground">Usar otra cuenta</button></form>
      </div>
    </main>
  )
}
