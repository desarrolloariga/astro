import { createAdminClient } from '@/lib/supabase/admin'
import { accesosProyecto, exigirProyecto } from '@/lib/proyecto-servidor'
import { opcionesProyecto, temaInterfaz } from '@/lib/proyecto'
import { PortalShell } from '@/components/proyecto/portal-shell'

export async function generateMetadata() {
  const { proyecto } = await exigirProyecto()
  return { title: proyecto.nombre, icons: proyecto.logos.find((l) => l.id === proyecto.logo_id)?.url }
}

/** Portal del proyecto: todo el tema de la app toma los colores que eligió en «Mi marca». */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { proyecto, usuario } = await exigirProyecto()
  const accesos = await accesosProyecto()
  const { count } = await createAdminClient().from('proyecto_pedidos').select('id', { count: 'exact', head: true }).eq('proyecto_id', proyecto.id).eq('estado', 'pendiente')
  return (
    <div style={temaInterfaz(proyecto.colores)} className="min-h-svh bg-background text-foreground">
      <PortalShell key={proyecto.id} id={proyecto.id} proyectos={opcionesProyecto(accesos.map((a) => a.proyecto))} nombre={proyecto.nombre} logo={proyecto.logos.find((l) => l.id === proyecto.logo_id)?.url ?? null}
        usuario={usuario.nombre} esAdmin={usuario.rol === 'administrador'} pendientes={count ?? 0}>
        {children}
      </PortalShell>
    </div>
  )
}
