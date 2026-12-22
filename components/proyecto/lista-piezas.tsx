'use client'

import Link from 'next/link'
import { useDeferredValue, useMemo, useState, useTransition } from 'react'
import { Check, Download, Eye, EyeOff, ImageOff, Link2, MessageCircle, Search, Share2, ShoppingBag, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { enlaceWhatsapp, quetzales, type Pieza } from '@/lib/proyecto'
import { crearCatalogo, enlaceDePieza, guardarMargen, guardarPrecio, ocultarPiezas } from '@/app/proyecto/acciones'
import { Vacio, boton, botonSuave, campo, tarjeta } from './comunes'

type Item = Omit<Pieza, 'descripcion'> & { descargas: string[] }
const TANDA = 48

async function bajar(urls: string[]) {
  for (const u of urls) {
    const a = Object.assign(document.createElement('a'), { href: u, download: '' })
    document.body.append(a)
    a.click()
    a.remove()
    await new Promise((r) => setTimeout(r, 450)) // el navegador descarta descargas simultáneas
  }
}

export function ListaPiezas({ piezas, margen, esAdmin, proyecto }: { piezas: Item[]; margen: number; esAdmin: boolean; proyecto: string }) {
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState(0)
  const [ver, setVer] = useState(TANDA)
  const [elegidas, setElegidas] = useState<Set<number>>(new Set())
  const [creando, setCreando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [pendiente, iniciar] = useTransition()
  const q = useDeferredValue(texto.trim().toLowerCase())

  const categorias = useMemo(() => [...new Map(piezas.map((p) => [p.categoria_id, p.categoria]))].sort((a, b) => a[1].localeCompare(b[1])), [piezas])
  const lista = useMemo(
    () => piezas.filter((p) => (!categoria || p.categoria_id === categoria) && (!q || `${p.nombre} ${p.codigo} ${p.material ?? ''} ${p.kilataje ?? ''}`.toLowerCase().includes(q))),
    [piezas, categoria, q],
  )
  const sel = piezas.filter((p) => elegidas.has(p.id))
  const avisar = (m: string) => { setAviso(m); setTimeout(() => setAviso(''), 2600) }
  const alternar = (id: number) => setElegidas((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n })

  const compartir = (p: Item, whatsapp: boolean) => iniciar(async () => {
    const r = await enlaceDePieza(p.id)
    if (!r.ok) return avisar(r.error)
    if (whatsapp) window.open(enlaceWhatsapp(null, `${p.nombre} · ${quetzales(p.precio)}\n${r.url}`), '_blank')
    else { await navigator.clipboard.writeText(r.url!).catch(() => window.prompt('Copia el enlace:', r.url)); avisar('Enlace copiado') }
  })
  const ocultar = (ids: number[], oculta: boolean) => iniciar(async () => {
    const r = await ocultarPiezas(ids, oculta)
    avisar(r.ok ? (oculta ? 'Ya no aparece en tus catálogos' : 'Visible en tus catálogos') : r.error)
  })

  return (
    <>
      {esAdmin && (
        <form action={guardarMargen} className={cn(tarjeta, 'flex flex-wrap items-end gap-3 p-4')}>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Tu margen general sobre el precio de ARIGA
            <span className="flex items-center gap-2"><input name="margen" type="number" min={0} max={900} step="0.1" defaultValue={margen} className={cn(campo, 'w-28')} /> %</span>
          </label>
          <button className={boton}>Aplicar</button>
          <p className="basis-full text-xs text-muted-foreground md:basis-auto md:flex-1">Se aplica a toda pieza sin precio propio. El precio de ARIGA es siempre el mínimo.</p>
        </form>
      )}

      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
          <input value={texto} onChange={(e) => { setTexto(e.target.value); setVer(TANDA) }} placeholder="Buscar por nombre, código o material" aria-label="Buscar piezas" className={cn(campo, 'pl-9')} />
        </label>
        <select value={categoria} onChange={(e) => { setCategoria(Number(e.target.value)); setVer(TANDA) }} aria-label="Categoría" className={cn(campo, 'w-auto')}>
          <option value={0}>Todas las categorías</option>
          {categorias.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
        </select>
        {lista.length > 0 && (
          <button type="button" className={botonSuave} onClick={() => setElegidas((s) => new Set([...s, ...lista.map((p) => p.id)]))}>Elegir las {lista.length}</button>
        )}
      </div>

      {lista.length === 0 ? (
        <Vacio>{piezas.length ? 'Ninguna pieza coincide con tu búsqueda.' : 'ARIGA aún no tiene joyería disponible. Aquí aparecerá en cuanto la publique.'}</Vacio>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {lista.slice(0, ver).map((p) => {
            const marcada = elegidas.has(p.id)
            return (
              <li key={p.id} className={cn(tarjeta, 'flex flex-col overflow-hidden', marcada && 'ring-2 ring-ring', p.oculta && 'opacity-60')}>
                <button type="button" onClick={() => alternar(p.id)} aria-pressed={marcada} aria-label={`Elegir ${p.nombre}`} className="relative aspect-square bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.fotos[0] ? <img src={p.fotos[0]} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain" /> : <ImageOff className="mx-auto h-8 w-8 text-neutral-300" />}
                  <span className={cn('absolute left-2 top-2 grid h-7 w-7 place-items-center rounded-full border-2', marcada ? 'border-primary bg-primary text-primary-foreground' : 'border-neutral-300 bg-white')}>{marcada && <Check className="h-4 w-4" />}</span>
                  {p.oculta && <span className="absolute bottom-2 left-2 rounded-full bg-black px-2 py-0.5 text-[11px] font-semibold text-white">Oculta</span>}
                </button>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <p className="line-clamp-2 text-sm font-semibold leading-snug">{p.nombre}</p>
                  <p className="text-xs text-muted-foreground">{[p.codigo, p.material, p.kilataje].filter(Boolean).join(' · ')}{p.existencia > 1 ? ` · ${p.existencia} unidades` : ''}</p>
                  <Precio key={`${p.precio}-${p.precio_propio}`} pieza={p} editable={esAdmin} avisar={avisar} />
                  <div className="mt-auto grid grid-cols-4 gap-1 pt-2">
                    <Accion titulo="Copiar enlace" onClick={() => compartir(p, false)} disabled={pendiente}><Link2 /></Accion>
                    <Accion titulo="Enviar por WhatsApp" onClick={() => compartir(p, true)} disabled={pendiente}><MessageCircle /></Accion>
                    <Accion titulo="Descargar fotos" onClick={() => bajar(p.descargas)} disabled={!p.descargas.length}><Download /></Accion>
                    {esAdmin && <Accion titulo={p.oculta ? 'Mostrar en mis catálogos' : 'Ocultar de mis catálogos'} onClick={() => ocultar([p.id], !p.oculta)} disabled={pendiente}>{p.oculta ? <Eye /> : <EyeOff />}</Accion>}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {lista.length > ver && <button type="button" className={cn(botonSuave, 'self-center')} onClick={() => setVer((v) => v + TANDA)}>Ver más ({lista.length - ver})</button>}

      {sel.length > 0 && (
        <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-xl md:bottom-6">
          <button type="button" onClick={() => { setElegidas(new Set()); setCreando(false) }} aria-label="Quitar selección" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-secondary"><X className="h-4 w-4" /></button>
          <span className="flex-1 whitespace-nowrap text-sm font-semibold">{sel.length} {sel.length === 1 ? 'pieza' : 'piezas'}</span>
          {creando ? (
            <form action={crearCatalogo} className="flex basis-full gap-2">
              <input type="hidden" name="tipo" value="seleccion" /><input type="hidden" name="productos" value={sel.map((p) => p.id).join(',')} />
              <input name="nombre" required autoFocus maxLength={80} placeholder="Nombre del catálogo" defaultValue={`Selección ${proyecto}`.slice(0, 80)} className={campo} />
              <button className={boton}>Crear</button>
            </form>
          ) : (
            <>
              <button type="button" className={botonSuave} onClick={() => { avisar('Descargando fotos…'); bajar(sel.flatMap((p) => p.descargas.slice(0, 1))) }}><Download className="h-4 w-4" /> Fotos</button>
              <Link className={botonSuave} href={`/proyecto/ventas/nueva?piezas=${sel.map((p) => p.id).join(',')}`}><ShoppingBag className="h-4 w-4" /> Vender</Link>
              <button type="button" className={boton} onClick={() => setCreando(true)}><Share2 className="h-4 w-4" /> Catálogo</button>
            </>
          )}
        </div>
      )}
      <p role="status" className={cn('pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-black px-4 py-2 text-sm font-semibold text-white transition-opacity', aviso ? 'opacity-100' : 'opacity-0')}>{aviso}</p>
    </>
  )
}

function Accion({ titulo, children, ...p }: { titulo: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" title={titulo} aria-label={titulo} {...p} className="grid h-10 place-items-center rounded-lg border border-border hover:bg-secondary disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4">{children}</button>
}

function Precio({ pieza: p, editable, avisar }: { pieza: Item; editable: boolean; avisar: (m: string) => void }) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(String(p.precio))
  const [pendiente, iniciar] = useTransition()
  const guardar = (precio: number | null) => iniciar(async () => {
    const r = await guardarPrecio(p.id, precio)
    if (r.ok) setEditando(false)
    avisar(r.ok ? 'Precio guardado' : r.error)
  })
  if (!editando) {
    return (
      <div className="mt-1">
        <button type="button" disabled={!editable} onClick={() => setEditando(true)} title={editable ? 'Cambiar precio' : undefined}
          className={cn('text-base font-bold tabular-nums', editable && 'underline decoration-dotted underline-offset-4')}>{quetzales(p.precio)}</button>
        <p className="text-xs text-muted-foreground">ARIGA: {quetzales(p.precio_ariga)}{p.precio_propio != null ? ' · precio propio' : ''}</p>
      </div>
    )
  }
  return (
    <form className="mt-1 flex flex-col gap-1.5" onSubmit={(e) => { e.preventDefault(); guardar(Number(valor)) }}>
      <input autoFocus type="number" step="0.01" min={p.precio_ariga} value={valor} onChange={(e) => setValor(e.target.value)} aria-label="Precio de venta" className={campo} />
      <div className="flex gap-1.5">
        <button disabled={pendiente} className={cn(boton, 'flex-1 px-2')}>Guardar</button>
        <button type="button" onClick={() => setEditando(false)} aria-label="Cancelar" className={cn(botonSuave, 'px-2.5')}><X className="h-4 w-4" /></button>
      </div>
      {p.precio_propio != null && <button type="button" disabled={pendiente} onClick={() => guardar(null)} className="text-left text-xs font-medium underline">Usar mi margen general</button>}
    </form>
  )
}
