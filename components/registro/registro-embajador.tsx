'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { LogoAstro } from '@/components/marca/logo-astro'
import { Orbitas } from '@/components/marca/orbitas'
import { FormularioRegistro } from '@/components/registro/formulario-registro'

type Supervisora = { id: number; nombre: string }

const BENEFICIOS = [
  { icono: 'estrella', texto: 'Acceso anticipado a marcas, lanzamientos y ofertas.' },
  { icono: 'joyeria', texto: 'Tu propio catálogo para compartir con tus clientes.' },
  { icono: 'cuenta', texto: 'Ganancias por cada venta de tu red.' },
]

const pill =
  'h-12 w-full rounded-full border-2 border-black bg-white px-5 text-base text-black outline-none transition-colors focus:border-[#F6A637]'

/**
 * Registro público de embajadores con el esquema visual de la guía ASTRO:
 * 1. Portada (fondo blanco con órbitas naranjas): elige a tu supervisora.
 * 2. Formulario: panel negro de marca + datos, con órbitas a los lados.
 */
export function RegistroEmbajador({ token, supervisoras, disponible }: { token: string; supervisoras: Supervisora[]; disponible: boolean }) {
  const pideSupervisora = disponible && supervisoras.length > 0
  const [paso, setPaso] = useState<'supervisora' | 'datos'>(pideSupervisora ? 'supervisora' : 'datos')
  const [supervisorId, setSupervisorId] = useState<number | null>(null)
  const elegida = supervisoras.find((s) => s.id === supervisorId) ?? null

  if (paso === 'supervisora') {
    return (
      <main className="relative grid min-h-svh place-items-center overflow-hidden bg-white px-6 py-12 text-black">
        <Orbitas tamano={2000} className="absolute left-1/2 top-1/2 hidden max-w-none -translate-x-1/2 -translate-y-1/2 md:block" />
        <Orbitas tamano={980} className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2 opacity-70 md:hidden" />
        <form
          className="relative flex w-full max-w-[360px] flex-col items-center gap-7 rounded-[32px] bg-white/90 px-5 py-8 text-center md:bg-transparent md:px-0 md:py-0"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (supervisorId) setPaso('datos')
          }}
        >
          <div className="flex flex-col items-center gap-3">
            <LogoAstro version="principal" ancho={230} prioridad />
            <p className="text-sm font-medium uppercase tracking-[0.14em] md:text-base">Registro de embajador</p>
          </div>
          <label className="flex w-full flex-col gap-2 text-sm font-bold">
            ¿Quién es tu supervisora?
            <span className="relative">
              <select
                value={supervisorId ?? ''}
                onChange={(ev) => setSupervisorId(Number(ev.target.value) || null)}
                required
                className={`${pill} cursor-pointer appearance-none pr-12 font-semibold`}
              >
                <option value="">Elige a tu supervisora</option>
                {supervisoras.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2" />
            </span>
          </label>
          <button
            type="submit"
            disabled={!supervisorId}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#F6A637] px-6 text-sm font-black uppercase tracking-wider text-black transition-colors hover:bg-black hover:text-[#F6A637] disabled:opacity-50 disabled:hover:bg-[#F6A637] disabled:hover:text-black"
          >
            Comenzar <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-xs text-black/60">Te toma un minuto. Quedarás en el equipo de tu supervisora.</p>
        </form>
      </main>
    )
  }

  return (
    <main className="relative min-h-svh overflow-hidden bg-white text-black">
      {/* Órbitas a los lados, como en la guía */}
      <Orbitas tamano={1000} className="absolute -left-[760px] top-1/2 hidden max-w-none -translate-y-1/2 lg:block" />
      <Orbitas tamano={1000} className="absolute -right-[760px] top-1/2 hidden max-w-none -translate-y-1/2 lg:block" />

      <div className="relative mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-0 md:min-h-svh md:grid-cols-2 md:gap-12 md:px-6 md:py-10">
        {/* Panel de marca */}
        <section className="relative flex flex-col justify-between gap-10 overflow-hidden bg-black px-6 py-10 text-white md:min-h-[600px] md:rounded-[28px] md:px-10">
          <Orbitas className="absolute -right-48 -top-40 opacity-80" tamano={560} />
          <div className="relative">
            <LogoAstro version="naranja" ancho={150} prioridad />
          </div>
          <div className="relative flex flex-col gap-5">
            <h1 className="text-4xl font-black leading-[1.05] md:text-[2.6rem]">
              Únete al Universo de Compras <span className="text-[#F6A637]">ASTRO</span>
            </h1>
            <p className="max-w-md text-base text-white/80">Crea tu cuenta de embajador y sé de los primeros en entrar. Muy pronto abrimos las puertas.</p>
            <ul className="flex flex-col gap-3">
              {BENEFICIOS.map((b) => (
                <li key={b.texto} className="flex items-center gap-3 text-sm">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F6A637]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/astro/icons/${b.icono}-negro.png`} alt="" width={22} height={22} />
                  </span>
                  {b.texto}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-white/50">ASTRO · Universo de Compras</p>
        </section>

        {/* Formulario */}
        <section className="flex flex-col justify-center gap-6 px-6 py-10 md:px-0">
          {disponible ? (
            <>
              <div className="flex flex-col gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-black/60">Registro de embajadores</p>
                <h2 className="text-3xl font-black leading-tight">Crea tu cuenta</h2>
                <p className="text-sm text-black/70">Te toma un minuto. Con tu correo y contraseña entras a tu cuenta.</p>
              </div>
              {elegida && (
                <div className="flex items-center justify-between gap-3 rounded-full border-2 border-[#F6A637] bg-[#FFF4E3] py-2 pl-5 pr-2 text-sm">
                  <span className="min-w-0 truncate">
                    Tu supervisora: <strong>{elegida.nombre}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaso('supervisora')}
                    className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold underline decoration-[#F6A637] decoration-2 underline-offset-4 hover:bg-white"
                  >
                    Cambiar
                  </button>
                </div>
              )}
              <FormularioRegistro token={token} supervisorId={elegida?.id ?? null} />
              <p className="text-center text-sm">
                ¿Ya tienes cuenta?{' '}
                <Link href="/login" className="font-bold underline decoration-[#F6A637] decoration-2 underline-offset-4">
                  Entra aquí
                </Link>
              </p>
            </>
          ) : (
            <div className="flex flex-col items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/astro/icons/estrella-naranja.png" alt="" width={48} height={48} />
              <h2 className="text-3xl font-black leading-tight">Este enlace ya no está disponible</h2>
              <p className="text-sm text-black/70">Puede haber vencido o completado su cupo. Pide a la persona que te invitó un nuevo enlace de registro.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
