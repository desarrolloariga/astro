'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ClipboardList, Gem, Home, LogOut, Palette, Receipt, Share2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { cerrarSesionProyecto } from '@/app/proyecto/acciones'
import { CambiarProyecto, useProyectoVigente, type OpcionProyecto } from './cambiar-proyecto'

const MENU = [
  { href: '/proyecto', etiqueta: 'Inicio', icono: Home },
  { href: '/proyecto/piezas', etiqueta: 'Piezas', icono: Gem },
  { href: '/proyecto/catalogos', etiqueta: 'Catálogos', icono: Share2 },
  { href: '/proyecto/pedidos', etiqueta: 'Pedidos', icono: ClipboardList },
  { href: '/proyecto/ventas', etiqueta: 'Ventas', icono: Receipt },
  { href: '/proyecto/marca', etiqueta: 'Mi marca', icono: Palette, soloAdmin: true },
]

export function PortalShell({ id, proyectos, nombre, logo, usuario, esAdmin, pendientes, children }: {
  id: number; proyectos: OpcionProyecto[]; nombre: string; logo: string | null; usuario: string; esAdmin: boolean; pendientes: number; children: React.ReactNode
}) {
  const ruta = usePathname()
  const varios = proyectos.length > 1
  useProyectoVigente(id, varios)
  const items = MENU.filter((m) => esAdmin || !m.soloAdmin)
  const activo = (h: string) => (h === '/proyecto' ? ruta === h : ruta.startsWith(h))
  const marca = logo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logo} alt={nombre} className="max-h-12 max-w-full object-contain object-left md:max-h-16" />
  ) : (
    <span className="truncate text-lg font-bold">{nombre}</span>
  )
  const globo = (h: string) => h.endsWith('/pedidos') && pendientes > 0 && (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sidebar-primary px-1 text-[11px] font-bold text-sidebar-primary-foreground" aria-label={`${pendientes} pendientes`}>{pendientes}</span>
  )
  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex min-h-24 items-center px-5 py-4">{marca}</div>
        {varios && <CambiarProyecto actual={id} opciones={proyectos} className="px-3 pb-3" />}
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {items.map((m) => (
            <Link key={m.href} href={m.href} aria-current={activo(m.href) ? 'page' : undefined}
              className={cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', activo(m.href) ? 'bg-sidebar-accent font-semibold' : 'opacity-80 hover:bg-sidebar-accent hover:opacity-100')}>
              <m.icono className="h-4.5 w-4.5" /> <span className="flex-1">{m.etiqueta}</span> {globo(m.href)}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4 text-sm">
          <p className="truncate font-semibold">{usuario}</p>
          <p className="truncate text-xs opacity-70">{nombre}</p>
          <form action={cerrarSesionProyecto}><button className="mt-3 flex items-center gap-2 text-xs font-medium opacity-80 hover:opacity-100"><LogOut className="h-3.5 w-3.5" /> Cerrar sesión</button></form>
        </div>
      </aside>

      <header className="sticky top-0 z-20 bg-sidebar px-4 text-sidebar-foreground md:hidden">
        <div className="flex h-16 items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center">{marca}</div>
        {esAdmin && <Link href="/proyecto/marca" aria-label="Mi marca" className="grid h-11 w-11 place-items-center"><Palette className="h-5 w-5" /></Link>}
        <form action={cerrarSesionProyecto}><button aria-label="Cerrar sesión" className="grid h-11 w-11 place-items-center"><LogOut className="h-5 w-5" /></button></form>
        </div>
        {varios && <CambiarProyecto actual={id} opciones={proyectos} className="pb-3" />}
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 py-6 pb-28 md:px-8 md:py-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 bg-sidebar pb-[env(safe-area-inset-bottom)] text-sidebar-foreground md:hidden">
        {items.filter((m) => !m.soloAdmin).map((m) => (
          <Link key={m.href} href={m.href} aria-current={activo(m.href) ? 'page' : undefined}
            className={cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium', activo(m.href) ? 'bg-sidebar-accent font-bold' : 'opacity-75')}>
            <m.icono className="h-5 w-5" /> {m.etiqueta}
            <span className="absolute right-3 top-1.5">{globo(m.href)}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
