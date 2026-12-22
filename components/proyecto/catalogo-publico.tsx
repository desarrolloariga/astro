'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, Gem, MessageCircle, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { enlaceWhatsapp, quetzales, type EntregaCliente } from '@/lib/proyecto'
import { enviarPedido, type ResultadoPedido } from '@/app/p/[token]/acciones'

type Pieza = { id: number; codigo: string; nombre: string; descripcion: string | null; categoria: string; detalles: string[]; precio: number; max: number; fotos: string[]; grandes: string[] }
type Tienda = {
  nombre: string; logo: string | null; portada: string | null; slogan: string | null; anuncio: string | null
  telefono: string | null; whatsapp: string | null; direccion: string | null; redes: string | null; entrega: EntregaCliente[]
}

const principal = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--p)] font-semibold text-[var(--p-t)] transition-opacity hover:opacity-90 disabled:opacity-50'
const campo = 'mt-1.5 w-full rounded-xl border bg-[var(--tar)] px-4 py-3 text-base text-[var(--tar-t)] outline-none focus:border-[var(--p)]'

/** Catálogo público de un proyecto, con su marca. Pensado para el celular: el cliente arma su pedido sin registrarse. */
export function CatalogoProyecto({ token, titulo, soloPieza, tienda: t, piezas }: { token: string; titulo: string; soloPieza: boolean; tienda: Tienda; piezas: Pieza[] }) {
  const [texto, setTexto] = useState('')
  const [categoria, setCategoria] = useState('')
  const [carrito, setCarrito] = useState<Record<number, number>>({})
  const [detalle, setDetalle] = useState<Pieza | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [aviso, setAviso] = useState('')
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)

  const categorias = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of piezas) m.set(p.categoria, (m.get(p.categoria) ?? 0) + 1)
    return [...m].sort((a, b) => a[0].localeCompare(b[0]))
  }, [piezas])
  const q = texto.trim().toLowerCase()
  const lista = piezas.filter((p) => (!categoria || p.categoria === categoria) && (!q || `${p.nombre} ${p.codigo} ${p.categoria} ${p.detalles.join(' ')}`.toLowerCase().includes(q)))
  const lineas = piezas.filter((p) => carrito[p.id])
  const cantidad = lineas.reduce((s, p) => s + carrito[p.id], 0)
  const total = lineas.reduce((s, p) => s + carrito[p.id] * p.precio, 0)

  const avisar = (m: string) => { setAviso(m); clearTimeout(reloj.current); reloj.current = setTimeout(() => setAviso(''), 1800) }
  const poner = (p: Pieza, n: number) => setCarrito((c) => { const r = { ...c }; if (n > 0) r[p.id] = Math.min(n, p.max); else delete r[p.id]; return r })
  const agregar = (p: Pieza) => {
    const n = carrito[p.id] ?? 0
    if (n >= p.max) { avisar(p.max === 1 ? 'Es una pieza única y ya está en tu pedido' : 'No hay más unidades disponibles'); return }
    poner(p, n + 1)
    avisar(`${p.nombre} agregado`)
  }

  return (
    <div className="min-h-svh bg-[var(--fon)] pb-28 text-[var(--fon-t)] md:pb-12">
      {t.anuncio && <p className="bg-[var(--p)] px-4 py-2 text-center text-sm font-medium text-[var(--p-t)]">{t.anuncio}</p>}
      <header className="sticky top-0 z-20 border-b border-[var(--enc-b)] bg-[var(--enc)] text-[var(--enc-t)]">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:flex-nowrap md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3 md:flex-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {t.logo ? <img src={t.logo} alt={t.nombre} className="h-12 max-w-52 object-contain object-left md:h-14" /> : <span className="truncate text-xl font-bold">{t.nombre}</span>}
          </div>
          {piezas.length > 1 && (
            <label className="relative order-last w-full md:order-none md:flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 opacity-60" />
              <input value={texto} onChange={(e) => setTexto(e.target.value)} type="search" placeholder="Buscar joyas" aria-label="Buscar joyas" className="h-12 w-full rounded-full border border-[var(--enc-b)] bg-transparent pl-11 pr-4 text-base outline-none placeholder:text-current placeholder:opacity-60 focus:border-[var(--p)]" />
            </label>
          )}
          <button type="button" onClick={() => setAbierto(true)} className="flex h-12 items-center gap-2 rounded-full border border-[var(--enc-b)] px-4 font-semibold" aria-label={`Mi pedido, ${cantidad} piezas`}>
            <ShoppingBag className="h-5 w-5" /><span className="hidden md:inline">Mi pedido</span>
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[var(--p)] px-1.5 text-xs font-bold text-[var(--p-t)]">{cantidad}</span>
          </button>
        </div>
        {categorias.length > 1 && (
          <nav aria-label="Categorías" className="mx-auto flex max-w-[1240px] gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] md:px-6">
            {[['', piezas.length] as [string, number], ...categorias].map(([c, n]) => (
              <button key={c} type="button" onClick={() => setCategoria(c)} aria-pressed={categoria === c}
                className={cn('h-10 shrink-0 rounded-full border px-4 text-sm font-semibold', categoria === c ? 'border-[var(--p)] bg-[var(--p)] text-[var(--p-t)]' : 'border-[var(--enc-b)]')}>
                {c || 'Todas'} <span className="opacity-70">{n}</span>
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-[1240px] px-4 py-5 md:px-6 md:py-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.portada && !soloPieza && <img src={t.portada} alt="" className="mb-6 aspect-[8/3] w-full rounded-2xl object-cover" />}
        {soloPieza && piezas[0] ? (
          <Ficha p={piezas[0]} t={t} n={carrito[piezas[0].id] ?? 0} agregar={agregar} suelta />
        ) : (
          <>
            <h1 className="text-2xl font-bold md:text-3xl">{categoria || titulo}</h1>
            {t.slogan && !categoria && <p className="mt-1 opacity-80">{t.slogan}</p>}
            {lista.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-current/30 px-4 py-14 text-center">
                <p className="font-semibold">{piezas.length ? 'No encontramos joyas con esa búsqueda' : soloPieza ? 'Esta pieza ya se vendió' : 'Por ahora no hay piezas disponibles'}</p>
                {piezas.length > 0 && <button type="button" onClick={() => { setTexto(''); setCategoria('') }} className={cn(principal, 'mt-4 h-11 px-5')}>Ver todas</button>}
              </div>
            ) : (
              <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
                {lista.map((p, i) => (
                  <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-[var(--bor)] bg-[var(--tar)] text-[var(--tar-t)]">
                    <button type="button" onClick={() => setDetalle(p)} aria-label={`Ver ${p.nombre}`} className="relative aspect-[4/5] bg-white md:aspect-square">
                      <Foto src={p.fotos[0]} alt={p.nombre} prioridad={i < 4} />
                      {carrito[p.id] > 0 && <span className="absolute bottom-2 left-2 rounded-full bg-black px-3 py-1 text-xs font-semibold text-white">{carrito[p.id]} en tu pedido</span>}
                    </button>
                    <div className="flex flex-1 flex-col p-3 md:p-4">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug md:text-base">{p.nombre}</p>
                      {p.detalles.length > 0 && <p className="mt-0.5 line-clamp-1 text-xs text-[var(--sua)]">{p.detalles.join(' · ')}</p>}
                      <p className="mb-3 mt-auto pt-2 text-lg font-bold tabular-nums text-[var(--pre)]">{quetzales(p.precio)}</p>
                      <button type="button" onClick={() => agregar(p)} className={cn(principal, 'h-11 text-sm')}><Plus className="h-4 w-4" /> Agregar</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      <footer className="mx-auto flex max-w-[1240px] flex-wrap gap-x-5 gap-y-1 border-t border-current/15 px-4 py-6 text-sm opacity-80 md:px-6">
        <b>{t.nombre}</b>{t.direccion && <span>{t.direccion}</span>}{t.telefono && <a href={`tel:${t.telefono}`}>Tel. {t.telefono}</a>}{t.redes && <span>{t.redes}</span>}
        {t.whatsapp && <a href={enlaceWhatsapp(t.whatsapp, `Hola, vi su catálogo "${titulo}".`)} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">Escríbenos por WhatsApp</a>}
      </footer>

      {cantidad > 0 && !abierto && !detalle && (
        <button type="button" onClick={() => setAbierto(true)} className="fixed inset-x-3 bottom-[calc(.75rem+env(safe-area-inset-bottom))] z-30 flex h-16 items-center gap-3 rounded-2xl bg-[var(--p)] px-4 text-[var(--p-t)] shadow-xl md:hidden">
          <ShoppingBag className="h-6 w-6" /><span className="flex-1 text-left font-bold">Ver pedido <span className="block text-xs font-normal opacity-85">{cantidad} {cantidad === 1 ? 'pieza' : 'piezas'}</span></span>
          <b className="tabular-nums">{quetzales(total)}</b><ChevronRight className="h-5 w-5" />
        </button>
      )}
      <p role="status" className={cn('pointer-events-none fixed bottom-24 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white transition-opacity md:bottom-8', aviso ? 'opacity-100' : 'opacity-0')}>{aviso}</p>

      {detalle && (
        <Hoja titulo={detalle.nombre} cerrar={() => setDetalle(null)} ancho="md:max-w-4xl" centro>
          <div className="overflow-y-auto p-4 md:p-6"><Ficha p={detalle} t={t} n={carrito[detalle.id] ?? 0} agregar={(p) => { agregar(p); setDetalle(null) }} /></div>
        </Hoja>
      )}
      {abierto && <Pedido token={token} t={t} lineas={lineas} carrito={carrito} total={total} poner={poner} vaciar={() => setCarrito({})} cerrar={() => setAbierto(false)} />}
    </div>
  )
}

function Foto({ src, alt, prioridad, className = 'object-contain' }: { src?: string; alt: string; prioridad?: boolean; className?: string }) {
  return src
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={src} alt={alt} loading={prioridad ? 'eager' : 'lazy'} className={cn('absolute inset-0 h-full w-full', className)} />
    : <span className="absolute inset-0 grid place-items-center bg-neutral-100 text-neutral-400"><Gem className="h-10 w-10" strokeWidth={1.2} /></span>
}

function Ficha({ p, t, n, agregar, suelta }: { p: Pieza; t: Tienda; n: number; agregar: (p: Pieza) => void; suelta?: boolean }) {
  const [i, setI] = useState(0)
  return (
    <div className={cn('grid gap-5 md:grid-cols-2 md:gap-8', suelta && 'rounded-2xl border border-[var(--bor)] bg-[var(--tar)] p-4 text-[var(--tar-t)] md:p-6')}>
      <div>
        <div className="relative aspect-square overflow-hidden rounded-xl bg-white"><Foto src={p.fotos[i]} alt="" prioridad /><Foto key={i} src={p.grandes[i]} alt={p.nombre} prioridad /></div>
        {p.fotos.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto">
            {p.fotos.map((f, k) => <button key={f} type="button" onClick={() => setI(k)} aria-label={`Foto ${k + 1}`} aria-pressed={k === i} className={cn('relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white', k === i ? 'border-[var(--p)]' : 'border-transparent')}><Foto src={f} alt="" /></button>)}
          </div>
        )}
      </div>
      <div className="flex flex-col">
        {suelta && <h1 className="text-2xl font-bold md:text-3xl">{p.nombre}</h1>}
        <p className="mt-1 text-sm text-[var(--sua)]">{[p.categoria, ...p.detalles].join(' · ')}</p>
        <p className="mt-3 text-3xl font-bold tabular-nums text-[var(--pre)]">{quetzales(p.precio)}</p>
        {p.descripcion && <p className="mt-4 whitespace-pre-line">{p.descripcion}</p>}
        <p className="mt-4 text-sm text-[var(--sua)]">{p.max === 1 ? 'Pieza única' : 'Disponible'} · Código {p.codigo}</p>
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" onClick={() => agregar(p)} disabled={n >= p.max} className={cn(principal, 'h-13 text-base')}>{n >= p.max ? <><Check className="h-5 w-5" /> Ya está en tu pedido</> : <><Plus className="h-5 w-5" /> Agregar a mi pedido</>}</button>
          {t.whatsapp && <a href={enlaceWhatsapp(t.whatsapp, `Hola, me interesa: ${p.nombre} (${p.codigo})`)} target="_blank" rel="noreferrer" className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border border-[var(--bor)] font-semibold"><MessageCircle className="h-5 w-5" /> Preguntar por WhatsApp</a>}
        </div>
      </div>
    </div>
  )
}

/** Hoja inferior en celular; panel derecho (o ventana centrada) en escritorio. Escape y el fondo la cierran. */
function Hoja({ titulo, cerrar, children, ancho = 'md:max-w-[420px]', centro }: { titulo: string; cerrar: () => void; children: React.ReactNode; ancho?: string; centro?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previo; d.close() }
  }, [])
  return (
    <dialog ref={ref} aria-label={titulo} onCancel={(e) => { e.preventDefault(); cerrar() }} onClick={(e) => { if (e.target === ref.current) cerrar() }}
      className={cn('fixed inset-x-0 bottom-0 top-auto m-0 flex max-h-[90svh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl bg-[var(--tar)] p-0 text-[var(--tar-t)] backdrop:bg-black/50',
        ancho, centro ? 'md:inset-0 md:m-auto md:h-fit md:rounded-3xl' : 'md:left-auto md:top-0 md:h-svh md:max-h-none md:rounded-none')}>
      <div className="flex items-center justify-between gap-3 border-b border-[var(--bor)] px-5 py-3.5"><h2 className="truncate text-lg font-bold">{titulo}</h2><button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--bor)]"><X className="h-5 w-5" /></button></div>
      {children}
    </dialog>
  )
}

function Pedido({ token, t, lineas, carrito, total, poner, vaciar, cerrar }: {
  token: string; t: Tienda; lineas: Pieza[]; carrito: Record<number, number>; total: number; poner: (p: Pieza, n: number) => void; vaciar: () => void; cerrar: () => void
}) {
  const [paso, setPaso] = useState(1)
  const [d, setD] = useState({ nombre: '', telefono: '', entrega: t.entrega[0] as string, direccion: '', ciudad: '', notas: '' })
  const [sitio, setSitio] = useState('')
  const [intento, setIntento] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [r, setR] = useState<ResultadoPedido | null>(null)
  const envio = d.entrega === 'envio'
  const falta = {
    nombre: !d.nombre.trim(), telefono: d.telefono.replace(/\D/g, '').length < 8, direccion: envio && !d.direccion.trim(), ciudad: envio && !d.ciudad.trim(),
  }
  const incompleto = Object.values(falta).some(Boolean)
  const dato = (k: keyof typeof d) => ({
    value: d[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD({ ...d, [k]: e.target.value }),
    'aria-invalid': intento && !!falta[k as keyof typeof falta], className: cn(campo, intento && falta[k as keyof typeof falta] ? 'border-red-600' : 'border-[var(--bor)]'),
  })
  const enviar = async () => {
    setIntento(true)
    if (incompleto) return
    setEnviando(true)
    const res = await enviarPedido(token, { cliente: d, lineas: lineas.map((p) => ({ id: p.id, cantidad: carrito[p.id] })), sitio }).catch(() => ({ ok: false as const, error: 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.' }))
    setEnviando(false)
    setR(res)
  }

  if (r?.ok) {
    return (
      <Hoja titulo="Pedido enviado" cerrar={() => { vaciar(); cerrar() }}>
        <div className="flex flex-col items-center gap-3 overflow-y-auto px-6 py-10 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-700 text-white"><Check className="h-8 w-8" /></span>
          <p className="text-2xl font-bold">¡Gracias, {d.nombre.trim().split(' ')[0]}!</p>
          <p>{t.nombre} recibió tu pedido <b>#{r.numero}</b> por <b>{quetzales(r.total)}</b>. Te contactarán al {d.telefono} para confirmar la disponibilidad y el pago.</p>
          {t.whatsapp && <a href={enlaceWhatsapp(t.whatsapp, `Hola, soy ${d.nombre}. Envié el pedido #${r.numero}.`)} target="_blank" rel="noreferrer" className={cn(principal, 'mt-3 h-13 w-full')}><MessageCircle className="h-5 w-5" /> Avisar por WhatsApp</a>}
          <button type="button" onClick={() => { vaciar(); cerrar() }} className="h-12 w-full rounded-xl border border-[var(--bor)] font-semibold">Seguir viendo</button>
        </div>
      </Hoja>
    )
  }
  return (
    <Hoja titulo={paso === 1 ? 'Tu pedido' : 'Tus datos'} cerrar={cerrar}>
      <div className="flex gap-2 px-5 pt-3" aria-hidden><span className="h-1 flex-1 rounded bg-[var(--p)]" /><span className={cn('h-1 flex-1 rounded', paso === 2 ? 'bg-[var(--p)]' : 'bg-[var(--bor)]')} /></div>
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {paso === 1 ? (
          lineas.length === 0 ? <p className="py-16 text-center text-[var(--sua)]">Aún no agregas piezas.</p> : (
            <ul className="divide-y divide-[var(--bor)]">
              {lineas.map((p) => (
                <li key={p.id} className="flex gap-3 py-3">
                  <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white"><Foto src={p.fotos[0]} alt="" /></span>
                  <div className="min-w-0 flex-1"><p className="font-semibold leading-snug">{p.nombre}</p><p className="mt-0.5 font-bold tabular-nums text-[var(--pre)]">{quetzales(p.precio)}</p>
                    <div className="mt-1.5 flex items-center gap-1">
                      {p.max > 1 && <><button type="button" aria-label="Quitar uno" onClick={() => poner(p, carrito[p.id] - 1)} className="grid h-10 w-10 place-items-center rounded-full border border-[var(--bor)]"><Minus className="h-4 w-4" /></button>
                        <span className="w-8 text-center font-semibold tabular-nums">{carrito[p.id]}</span>
                        <button type="button" aria-label="Agregar uno" disabled={carrito[p.id] >= p.max} onClick={() => poner(p, carrito[p.id] + 1)} className="grid h-10 w-10 place-items-center rounded-full border border-[var(--bor)] disabled:opacity-30"><Plus className="h-4 w-4" /></button></>}
                      <button type="button" onClick={() => poner(p, 0)} className="ml-auto h-10 px-2 text-sm underline underline-offset-4">Quitar</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : (
          <div className="flex flex-col gap-4 text-sm font-medium">
            <label>Nombre<input autoComplete="name" maxLength={120} {...dato('nombre')} /></label>
            <label>Teléfono<input type="tel" autoComplete="tel" maxLength={40} {...dato('telefono')} /></label>
            {t.entrega.length > 1 && (
              <fieldset className="grid grid-cols-2 gap-2"><legend className="mb-1.5">¿Cómo lo recibes?</legend>
                {([['envio', 'Envío a domicilio'], ['retiro', 'Recojo en la sucursal']] as const).map(([v, e]) => (
                  <label key={v} className={cn('flex min-h-13 cursor-pointer items-center rounded-xl border-2 px-3', d.entrega === v ? 'border-[var(--p)]' : 'border-[var(--bor)]')}><input type="radio" name="entrega" className="sr-only" checked={d.entrega === v} onChange={() => setD({ ...d, entrega: v })} />{e}</label>
                ))}
              </fieldset>
            )}
            {envio ? <><label>Dirección<input autoComplete="street-address" maxLength={300} {...dato('direccion')} /></label><label>Ciudad o municipio<input autoComplete="address-level2" maxLength={80} {...dato('ciudad')} /></label></>
              : t.direccion && <p className="font-normal text-[var(--sua)]">Recoges en: {t.direccion}</p>}
            <label>Notas (opcional)<textarea rows={2} maxLength={500} {...dato('notas')} /></label>
            <input value={sitio} onChange={(e) => setSitio(e.target.value)} name="sitio" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
            {intento && incompleto && <p role="alert" className="text-red-700">Completa los campos marcados. El teléfono lleva 8 dígitos.</p>}
            {r && !r.ok && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-800">{r.error}</p>}
          </div>
        )}
      </div>
      <div className="border-t border-[var(--bor)] px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
        <p className="mb-3 flex items-baseline justify-between"><span>Total</span><b className="text-2xl tabular-nums">{quetzales(total)}</b></p>
        <div className="flex gap-2">
          {paso === 2 && <button type="button" onClick={() => setPaso(1)} className="h-13 rounded-xl border border-[var(--bor)] px-5 font-semibold">Atrás</button>}
          <button type="button" disabled={!lineas.length || enviando} onClick={() => (paso === 1 ? setPaso(2) : enviar())} className={cn(principal, 'h-13 flex-1 text-base')}>{paso === 1 ? 'Continuar' : enviando ? 'Enviando…' : 'Enviar pedido'}</button>
        </div>
      </div>
    </Hoja>
  )
}
