'use client'

import { useState } from 'react'
import { guardarVisibilidad } from '@/app/(app)/produccion/acciones'

/**
 * Casilla que se guarda al tocarla: si un artículo se muestra en el catálogo de ASTRO o en el de los proyectos.
 * Quien la usa le pone `key` con el valor actual, para que un cambio masivo la vuelva a pintar.
 */
export function CasillaVisibilidad({ id, donde, valor, etiqueta, visible = false, alGuardar }: { id: number; donde: 'catalogo' | 'proyectos'; valor: boolean; etiqueta: string; visible?: boolean; alGuardar?: (v: boolean) => void }) {
  const [marcada, setMarcada] = useState(valor)
  const [error, setError] = useState('')
  // Estado propio y no una transición: así se libera al guardar, sin esperar a que la página se refresque.
  const [guardando, setGuardando] = useState(false)

  async function cambiar(v: boolean) {
    setMarcada(v)
    setError('')
    setGuardando(true)
    const fallo = await guardarVisibilidad([id], { [donde]: v }).catch(() => 'No se guardó')
    if (fallo) {
      setMarcada(!v)
      setError(fallo)
    } else alGuardar?.(v)
    setGuardando(false)
  }

  return (
    <label className={visible ? 'flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium' : 'inline-flex cursor-pointer flex-col items-center p-1'}>
      <input
        type="checkbox"
        checked={marcada}
        disabled={guardando}
        aria-label={etiqueta}
        className="h-4 w-4 cursor-pointer accent-primary disabled:opacity-50"
        onChange={(e) => cambiar(e.target.checked)}
      />
      {visible && etiqueta}
      {error && <span role="alert" className="text-[11px] text-destructive">{error}</span>}
    </label>
  )
}
