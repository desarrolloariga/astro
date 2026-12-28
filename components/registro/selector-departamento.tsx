'use client'

import { useState, useTransition } from 'react'
import { OPCIONES_DEPARTAMENTO } from '@/lib/departamentos'
import { guardarDepartamento } from '@/app/(app)/admin/usuarios/registro/embajadores/acciones'

/** Administración completa el departamento de quienes se registraron antes de que el formulario lo pidiera. */
export function SelectorDepartamento({ id, nombre, valor }: { id: number; nombre: string; valor: string | null }) {
  const [actual, setActual] = useState(valor ?? '')
  const [error, setError] = useState(false)
  const [guardando, iniciar] = useTransition()
  return (
    <>
      <select value={actual} disabled={guardando} aria-label={`Departamento de ${nombre}`} className="w-36 rounded-md border border-input bg-background px-2 py-1.5 text-sm disabled:opacity-60"
        onChange={(e) => { const v = e.target.value, previo = actual; setActual(v); setError(false); iniciar(async () => { if (!(await guardarDepartamento(id, v).catch(() => false))) { setActual(previo); setError(true) } }) }}>
        <option value="">Sin dato</option>
        {OPCIONES_DEPARTAMENTO.map((d) => <option key={d}>{d}</option>)}
      </select>
      {error && <span role="alert" className="block text-xs text-destructive">No se guardó</span>}
    </>
  )
}
