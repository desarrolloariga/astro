'use client'

import { useEffect } from 'react'
import { COOKIE_PROYECTO } from '@/lib/proyecto'
import { elegirProyecto } from '@/app/proyecto/acciones'

export type OpcionProyecto = { id: number; nombre: string }

/** Desplegable para pasar a otro proyecto sin cerrar sesión. */
export function CambiarProyecto({ actual, opciones, className }: { actual: number; opciones: OpcionProyecto[]; className?: string }) {
  return (
    <form action={elegirProyecto} className={className}>
      <select key={actual} name="proyecto" defaultValue={actual} aria-label="Cambiar de proyecto" onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-10 w-full truncate rounded-lg border border-sidebar-border bg-sidebar-accent px-2.5 text-sm font-semibold text-sidebar-foreground">
        {opciones.map((o) => <option key={o.id} value={o.id} className="bg-white text-black">{o.nombre}</option>)}
      </select>
    </form>
  )
}

/**
 * El proyecto elegido vale para todo el navegador. Si se cambia en otra pestaña,
 * esta seguiría mostrando el anterior y guardaría en el nuevo: antes de cualquier
 * clic o envío se compara, y si ya no coincide se recarga sin hacer nada más.
 */
export function useProyectoVigente(actual: number, activo: boolean) {
  useEffect(() => {
    if (!activo) return
    const revisar = (e: Event) => {
      const elegido = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE_PROYECTO}=`))?.split('=')[1]
      if (elegido === String(actual)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      window.location.assign('/proyecto')
    }
    const eventos = ['focus', 'click', 'submit'] as const
    eventos.forEach((n) => window.addEventListener(n, revisar, true))
    return () => eventos.forEach((n) => window.removeEventListener(n, revisar, true))
  }, [actual, activo])
}
