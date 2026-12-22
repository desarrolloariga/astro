'use client'

import { useState, useTransition } from 'react'
import { Minus, Plus, Search, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { quetzales } from '@/lib/proyecto'
import { registrarVenta, type VentaNueva } from '@/app/proyecto/acciones'
import { Aviso, boton, campo, etiqueta, tarjeta } from './comunes'

type Item = { id: number; codigo: string; nombre: string; precio: number; precio_ariga: number; existencia: number; foto: string | null }

export function FormularioVenta({ piezas, iniciales, pedidoId, cliente: c0 }: { piezas: Item[]; iniciales: VentaNueva['lineas']; pedidoId: number | null; cliente: VentaNueva['cliente'] }) {
  const [lineas, setLineas] = useState(iniciales)
  const [c, setC] = useState(c0)
  const [texto, setTexto] = useState('')
  const [error, setError] = useState('')
  const [pendiente, iniciar] = useTransition()
  const de = (id: number) => piezas.find((p) => p.id === id)!
  const q = texto.trim().toLowerCase()
  const encontradas = q ? piezas.filter((p) => !lineas.some((l) => l.id === p.id) && `${p.nombre} ${p.codigo}`.toLowerCase().includes(q)).slice(0, 8) : []
  const total = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0)
  const costo = lineas.reduce((s, l) => s + de(l.id).precio_ariga * l.cantidad, 0)
  const cambiar = (id: number, d: Partial<VentaNueva['lineas'][number]>) => setLineas((ls) => ls.map((l) => (l.id === id ? { ...l, ...d } : l)))
  const bajo = lineas.some((l) => !(l.precio >= de(l.id).precio_ariga))
  const dato = (k: keyof typeof c) => ({ value: c[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value }), className: campo })

  return (
    <form className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]"
      onSubmit={(e) => { e.preventDefault(); setError(''); iniciar(async () => { const r = await registrarVenta({ pedidoId, cliente: c, lineas }); if (r?.error) setError(r.error) }) }}>
      <section className={cn(tarjeta, 'flex flex-col gap-3 p-4')}>
        <h2 className="font-bold">Piezas</h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 opacity-50" />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }} placeholder="Buscar pieza por nombre o código" aria-label="Buscar pieza" className={cn(campo, 'pl-9')} />
          {encontradas.length > 0 && (
            <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-auto rounded-lg border border-border bg-popover shadow-lg">
              {encontradas.map((p) => (
                <li key={p.id}><button type="button" onClick={() => { setLineas([...lineas, { id: p.id, cantidad: 1, precio: p.precio }]); setTexto('') }} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-secondary">
                  <Foto src={p.foto} /><span className="min-w-0 flex-1 truncate">{p.nombre} <span className="text-muted-foreground">{p.codigo}</span></span><b className="tabular-nums">{quetzales(p.precio)}</b>
                </button></li>
              ))}
            </ul>
          )}
          {q && !encontradas.length && <p className="mt-2 text-sm text-muted-foreground">No hay piezas disponibles con ese nombre.</p>}
        </div>
        {lineas.length === 0 && <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-sm text-muted-foreground">Busca y agrega la pieza que vendiste.</p>}
        <ul className="divide-y divide-border">
          {lineas.map((l) => {
            const p = de(l.id)
            const mal = !(l.precio >= p.precio_ariga)
            return (
              <li key={l.id} className="flex flex-wrap items-center gap-3 py-3">
                <Foto src={p.foto} />
                <div className="min-w-32 flex-1"><p className="text-sm font-semibold">{p.nombre}</p><p className={cn('text-xs', mal ? 'font-semibold text-red-700' : 'text-muted-foreground')}>{p.codigo} · mínimo {quetzales(p.precio_ariga)}</p></div>
                {p.existencia > 1 && (
                  <div className="flex items-center rounded-lg border border-border">
                    <button type="button" aria-label="Quitar uno" disabled={l.cantidad <= 1} onClick={() => cambiar(l.id, { cantidad: l.cantidad - 1 })} className="grid h-10 w-10 place-items-center disabled:opacity-30"><Minus className="h-4 w-4" /></button>
                    <span className="w-7 text-center text-sm font-semibold tabular-nums">{l.cantidad}</span>
                    <button type="button" aria-label="Agregar uno" disabled={l.cantidad >= p.existencia} onClick={() => cambiar(l.id, { cantidad: l.cantidad + 1 })} className="grid h-10 w-10 place-items-center disabled:opacity-30"><Plus className="h-4 w-4" /></button>
                  </div>
                )}
                <input type="number" step="0.01" min={p.precio_ariga} required defaultValue={l.precio} onChange={(e) => cambiar(l.id, { precio: Number(e.target.value) })} aria-label={`Precio de ${p.nombre}`} className={cn(campo, 'w-28 text-right tabular-nums')} />
                <button type="button" aria-label={`Quitar ${p.nombre}`} onClick={() => setLineas(lineas.filter((x) => x.id !== l.id))} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-secondary"><Trash2 className="h-4 w-4" /></button>
              </li>
            )
          })}
        </ul>
      </section>

      <section className={cn(tarjeta, 'flex flex-col gap-3 p-4 lg:sticky lg:top-6')}>
        <h2 className="font-bold">Cliente y entrega</h2>
        <label className={etiqueta}>Nombre<input required maxLength={120} {...dato('nombre')} /></label>
        <label className={etiqueta}>Teléfono<input type="tel" required={c.entrega === 'ariga'} maxLength={40} {...dato('telefono')} /></label>
        <fieldset className="grid grid-cols-2 gap-2 text-sm">
          <legend className="mb-1.5 font-medium">¿Quién entrega?</legend>
          {[['sucursal', 'Nosotros, en la sucursal'], ['ariga', 'ARIGA la envía al cliente']].map(([v, t]) => (
            <label key={v} className={cn('flex cursor-pointer items-center rounded-lg border p-3 font-medium', c.entrega === v ? 'border-ring ring-1 ring-ring' : 'border-border')}>
              <input type="radio" name="entrega" className="sr-only" checked={c.entrega === v} onChange={() => setC({ ...c, entrega: v })} />{t}
            </label>
          ))}
        </fieldset>
        {c.entrega === 'ariga' && <>
          <label className={etiqueta}>Dirección<input required maxLength={300} {...dato('direccion')} /></label>
          <label className={etiqueta}>Ciudad o municipio<input required maxLength={80} {...dato('ciudad')} /></label>
        </>}
        <label className={etiqueta}>¿Cómo te pagó?
          <select {...dato('metodo_pago')}>{['Efectivo', 'Transferencia', 'Depósito', 'Tarjeta', 'Pendiente'].map((m) => <option key={m}>{m}</option>)}</select>
        </label>
        <label className={etiqueta}>Notas<textarea rows={2} maxLength={500} {...dato('notas')} /></label>
        <dl className="border-t border-border pt-3 text-sm">
          <div className="flex items-baseline justify-between"><dt className="font-semibold">Total al cliente</dt><dd className="text-2xl font-bold tabular-nums">{quetzales(total)}</dd></div>
          <div className="flex justify-between text-muted-foreground"><dt>Para ARIGA</dt><dd className="tabular-nums">{quetzales(costo)}</dd></div>
          <div className="flex justify-between text-muted-foreground"><dt>Tu ganancia</dt><dd className="tabular-nums">{quetzales(total - costo)}</dd></div>
        </dl>
        <Aviso error={error} />
        <button disabled={pendiente || !lineas.length || bajo} className={cn(boton, 'min-h-12 text-base')}>{pendiente ? 'Guardando…' : 'Confirmar venta'}</button>
      </section>
    </form>
  )
}

function Foto({ src }: { src: string | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-lg bg-white object-contain" /> : <span className="h-12 w-12 shrink-0 rounded-lg bg-secondary" />
}
