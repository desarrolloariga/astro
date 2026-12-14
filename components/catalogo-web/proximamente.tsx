import Link from 'next/link'
import type { ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { tienePermiso } from '@/lib/permisos'
import { obtenerContexto } from '@/lib/contexto'
import { cerrarSesion } from '@/app/(auth)/acciones'
import { lanzamientoFuturo, leerProximamente, type ConfigProximamente } from '@/lib/catalogo-web/proximamente'
import { LogoAstro } from '@/components/marca/logo-astro'
import { Orbitas } from '@/components/marca/orbitas'
import { CuentaRegresiva } from '@/components/registro/cuenta-regresiva'

/** La última palabra del titular va en naranja (regla de titulares del manual de marca). */
function Titular({ texto }: { texto: string }) {
  const limpio = texto.trim()
  const i = limpio.lastIndexOf(' ')
  if (i < 0) return <span className="text-[#F6A637]">{limpio}</span>
  return (
    <>
      {limpio.slice(0, i + 1)}
      <span className="text-[#F6A637]">{limpio.slice(i + 1)}</span>
    </>
  )
}

/** Tarjeta negra del aviso «Próximamente». También sirve de vista previa en la configuración. */
export function TarjetaProximamente({ config, accion }: { config: ConfigProximamente; accion?: ReactNode }) {
  return (
    <div className="relative w-full max-w-xl overflow-hidden rounded-[28px] bg-black text-white shadow-2xl ring-1 ring-white/10">
      <div className="h-1.5 bg-[#F6A637]" />
      <Orbitas className="absolute -right-40 -top-32 opacity-80" tamano={460} />
      <Orbitas className="absolute -bottom-52 -left-52 opacity-30" tamano={420} />
      <div className="relative flex flex-col gap-6 px-7 py-9 sm:px-10 sm:py-11">
        <LogoAstro version="naranja" ancho={120} />
        <div className="flex flex-col gap-4">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-[#F6A637] px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/astro/icons/estrella-negro.png" alt="" width={14} height={14} />
            {config.etiqueta}
          </span>
          <h2 className="text-3xl font-black leading-[1.05] sm:text-[2.6rem]">
            <Titular texto={config.titulo} />
          </h2>
          <p className="max-w-md text-base text-white/75">{config.mensaje}</p>
        </div>
        {lanzamientoFuturo(config.fecha_lanzamiento) && <CuentaRegresiva fecha={config.fecha_lanzamiento as string} />}
        {accion}
      </div>
    </div>
  )
}

/**
 * Envuelve las páginas del catálogo. Con «Próximamente» encendido, el catálogo
 * queda difuminado e inactivo detrás del aviso. Quien configura el catálogo
 * (administración, coordinación, mercadeo) lo sigue usando normal, con un
 * recordatorio de que el aviso está encendido.
 */
export async function CapaProximamente({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const [{ data }, puedeConfigurar, contexto] = await Promise.all([
    supabase.from('catalogo_config').select('valor').eq('clave', 'proximamente').maybeSingle(),
    tienePermiso('catalogo', 'configurar'),
    obtenerContexto(),
  ])
  // Sin sesión (links públicos), con sesión normal, o preregistrado (solo tiene el catálogo: no hay inicio al cual volver).
  const sesion: Sesion = !contexto ? 'publico' : contexto.usuario.rol === 'preregistro' ? 'preregistro' : 'interna'
  const config = leerProximamente(data?.valor)
  if (!config.activo) return <>{children}</>

  if (puedeConfigurar) {
    return (
      <>
        {children}
        <Link
          href="/admin/catalogo?tab=proximamente"
          className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-black px-4 py-2 text-xs font-bold text-white shadow-lg ring-2 ring-[#F6A637] md:bottom-6 print:hidden"
        >
          <span className="text-[#F6A637]">●</span> «Próximamente» encendido: la red ve el catálogo bloqueado · Configurar
        </Link>
      </>
    )
  }

  return (
    <CapaBloqueo config={config} sesion={sesion}>
      {children}
    </CapaBloqueo>
  )
}

/** El catálogo difuminado e inactivo, con el aviso encima. */
type Sesion = 'publico' | 'interna' | 'preregistro'

export function CapaBloqueo({ config, sesion, children }: { config: ConfigProximamente; sesion: Sesion; children: ReactNode }) {
  return (
    <>
      <div inert className="contents">
        {children}
      </div>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-proximamente"
        className="fixed inset-0 z-[200] grid place-items-center overflow-y-auto bg-black/35 p-4 backdrop-blur-md print:hidden"
      >
        <span id="titulo-proximamente" className="sr-only">
          {config.titulo}
        </span>
        <TarjetaProximamente
          config={config}
          accion={
            sesion === 'interna' ? (
              <Link
                href="/inicio"
                className="inline-flex items-center justify-center self-start rounded-full bg-[#F6A637] px-7 py-3.5 text-sm font-black uppercase tracking-wider text-black transition-colors hover:bg-white"
              >
                Ir al inicio
              </Link>
            ) : sesion === 'preregistro' ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                <p className="text-sm text-white/70">Ya tienes tu lugar: te avisaremos por WhatsApp y correo el día del lanzamiento.</p>
                <form action={cerrarSesion}>
                  <button type="submit" className="rounded-full border border-white/30 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-[#F6A637] hover:text-[#F6A637]">
                    Cerrar sesión
                  </button>
                </form>
              </div>
            ) : (
              <p className="text-sm text-white/60">Te avisaremos cuando abramos las puertas.</p>
            )
          }
        />
      </div>
    </>
  )
}
