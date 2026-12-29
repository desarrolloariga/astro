'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

/** El video de la web dura 7.5 s en bucle: se corta aquí para no hacer esperar. */
const DURACION = 3

/**
 * Animación de marca al iniciar sesión, 3 s y sin sonido: cargando.mp4 (horizontal, en bucle) en la
 * web e ingreso.mp4 (vertical) en el teléfono. El layout la muestra una sola vez, cuando el inicio
 * de sesión dejó la cookie. Tocar la pantalla o cualquier tecla la salta, y si el video no arranca pronto se quita sola: nunca impide entrar.
 */
export function AnimacionIngreso() {
  const [estado, setEstado] = useState<'viendo' | 'saliendo' | 'fin'>('viendo')
  const video = useRef<HTMLVideoElement>(null)
  const salir = useCallback(() => setEstado((e) => (e === 'viendo' ? 'saliendo' : e)), [])

  useEffect(() => {
    document.cookie = 'astro_ingreso=; path=/; max-age=0'
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setEstado('fin')
      return
    }
    const v = video.current!
    v.src = window.matchMedia('(min-width: 768px)').matches ? '/astro/cargando.mp4' : '/astro/ingreso.mp4'
    // AbortError solo avisa que el arranque se reinició; si de verdad no arranca, lo quita el tope de abajo.
    v.play().catch((e: DOMException) => { if (e.name !== 'AbortError') salir() })
    const arranque = setTimeout(() => { if (v.currentTime === 0) salir() }, 2500)
    const tope = setTimeout(salir, 7000)
    window.addEventListener('keydown', salir)
    return () => { clearTimeout(arranque); clearTimeout(tope); window.removeEventListener('keydown', salir) }
  }, [salir])

  useEffect(() => {
    if (estado !== 'saliendo') return
    const t = setTimeout(() => setEstado('fin'), 400)
    return () => clearTimeout(t)
  }, [estado])

  if (estado === 'fin') return null
  return (
    <div onClick={salir} aria-hidden="true" className={cn('fixed inset-0 z-[500] bg-white transition-opacity duration-[400ms] motion-reduce:hidden print:hidden', estado === 'saliendo' && 'pointer-events-none opacity-0')}>
      <video ref={video} muted playsInline preload="auto" onTimeUpdate={(e) => { if (e.currentTarget.currentTime >= DURACION) salir() }} onEnded={salir} onError={salir} className="h-full w-full object-cover" />
    </div>
  )
}
