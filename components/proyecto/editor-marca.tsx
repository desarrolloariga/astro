'use client'

import { useState, type CSSProperties } from 'react'
import { ShoppingBag, Trash2, Upload } from 'lucide-react'
import { useFormStatus } from 'react-dom'
import { cn } from '@/lib/utils'
import {
  CAMPOS_CATALOGO, CAMPOS_INTERFAZ, COLORES_CATALOGO, COLORES_INTERFAZ, POSICIONES, contraste, esHex, quetzales, temaCatalogo, temaInterfaz, type MarcaAgua, type Proyecto,
} from '@/lib/proyecto'
import { eliminarLogo, guardarMarca, subirLogo } from '@/app/proyecto/acciones'
import { boton, botonSuave, campo, etiqueta, tarjeta } from './comunes'

type Muestra = { nombre: string; precio: number; foto: string; original: string } | null
const USOS = [['logo_id', 'En este portal'], ['logo_catalogo_id', 'En tus catálogos'], ['logo_marca_agua_id', 'En la marca de agua']] as const

export function EditorMarca({ proyecto: p, muestra }: { proyecto: Proyecto; muestra: Muestra }) {
  const [ui, setUi] = useState(p.colores)
  const [cat, setCat] = useState(p.colores_catalogo)
  const [ma, setMa] = useState<MarcaAgua>(p.marca_agua)
  const [logos, setLogos] = useState({ logo_id: p.logo_id, logo_catalogo_id: p.logo_catalogo_id, logo_marca_agua_id: p.logo_marca_agua_id })
  const [slogan, setSlogan] = useState(p.slogan ?? '')
  const url = (id: number | null) => p.logos.find((l) => l.id === id)?.url ?? null

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <section className={cn(tarjeta, 'flex flex-col gap-4 p-4')}>
          <div><h2 className="font-bold">Tus logos</h2><p className="text-sm text-muted-foreground">Sube los que uses: a color, en blanco, solo el símbolo. Mejor en PNG con fondo transparente.</p></div>
          {p.logos.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {p.logos.map((l) => (
                <li key={l.id} className="overflow-hidden rounded-lg border border-border">
                  {/* Cuadrícula de fondo: deja ver los logos blancos y los transparentes. */}
                  <div className="grid h-24 place-items-center p-3" style={{ background: 'repeating-conic-gradient(#b9b9b9 0 25%, #d6d6d6 0 50%) 0 0/16px 16px' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.url} alt={l.nombre} className="max-h-full max-w-full object-contain" />
                  </div>
                  <form action={eliminarLogo} className="flex items-center justify-between gap-2 px-2.5 py-1 text-xs">
                    <input type="hidden" name="id" value={l.id} /><span className="truncate font-medium">{l.nombre}</span>
                    <button aria-label={`Eliminar ${l.nombre}`} onClick={(e) => { if (!window.confirm(`¿Eliminar "${l.nombre}"? Se quitará de donde lo uses.`)) e.preventDefault() }} className="grid h-9 w-9 shrink-0 place-items-center rounded-md hover:bg-secondary"><Trash2 className="h-3.5 w-3.5" /></button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <form action={subirLogo} className="flex flex-wrap items-end gap-2">
            <label className={cn(etiqueta, 'min-w-40 flex-1')}>Nombre<input name="nombre" maxLength={60} placeholder="Ej. Logo blanco" className={campo} /></label>
            <label className={cn(etiqueta, 'min-w-52 flex-1')}>Archivo<input name="logo" type="file" required accept="image/png,image/jpeg,image/webp" className={cn(campo, 'text-sm')} /></label>
            <Enviar className={botonSuave} cargando="Subiendo…"><Upload className="h-4 w-4" /> Subir logo</Enviar>
          </form>
        </section>

        <form id="marca" action={guardarMarca} className="flex flex-col gap-5">
          <section className={cn(tarjeta, 'grid gap-4 p-4 sm:grid-cols-3')}>
            <h2 className="font-bold sm:col-span-3">Dónde va cada logo</h2>
            {USOS.map(([k, t]) => (
              <label key={k} className={etiqueta}>{t}
                <select name={k} value={logos[k] ?? ''} onChange={(e) => setLogos({ ...logos, [k]: Number(e.target.value) || null })} className={campo}>
                  <option value="">{k === 'logo_marca_agua_id' ? 'Sin marca de agua' : 'Solo el nombre'}</option>
                  {p.logos.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
                </select>
              </label>
            ))}
          </section>

          <section className={cn(tarjeta, 'grid gap-4 p-4 sm:grid-cols-3')}>
            <h2 className="font-bold sm:col-span-3">Marca de agua de las fotos</h2>
            <label className="flex items-center gap-2 text-sm font-medium sm:col-span-3"><input type="checkbox" name="ma_activa" checked={ma.activa} onChange={(e) => setMa({ ...ma, activa: e.target.checked })} /> Poner mi logo sobre las fotos de catálogos, enlaces y descargas</label>
            <label className={etiqueta}>Posición<select name="ma_posicion" value={ma.posicion} onChange={(e) => setMa({ ...ma, posicion: e.target.value as MarcaAgua['posicion'] })} className={campo}>{POSICIONES.map((x) => <option key={x.valor} value={x.valor}>{x.etiqueta}</option>)}</select></label>
            <label className={etiqueta}>Tamaño: {ma.tamano}%<input type="range" name="ma_tamano" min={10} max={90} value={ma.tamano} onChange={(e) => setMa({ ...ma, tamano: Number(e.target.value) })} className="h-10 accent-primary" /></label>
            <label className={etiqueta}>Intensidad: {ma.opacidad}%<input type="range" name="ma_opacidad" min={10} max={100} value={ma.opacidad} onChange={(e) => setMa({ ...ma, opacidad: Number(e.target.value) })} className="h-10 accent-primary" /></label>
          </section>

          <Colores titulo="Colores de este portal" prefijo="ui" campos={CAMPOS_INTERFAZ} valor={ui} cambiar={setUi} defecto={COLORES_INTERFAZ} />
          <Colores titulo="Colores de tus catálogos" prefijo="cat" campos={CAMPOS_CATALOGO} valor={cat} cambiar={setCat} defecto={COLORES_CATALOGO} />

          <section className={cn(tarjeta, 'grid gap-4 p-4 sm:grid-cols-2')}>
            <h2 className="font-bold sm:col-span-2">Lo que ve tu cliente</h2>
            <label className={etiqueta}>Frase bajo tu nombre<input name="slogan" value={slogan} onChange={(e) => setSlogan(e.target.value)} maxLength={120} className={campo} /></label>
            <label className={etiqueta}>Anuncio en la franja superior<input name="anuncio" defaultValue={p.anuncio ?? ''} maxLength={120} className={campo} /></label>
            <label className={etiqueta}>WhatsApp<input name="whatsapp" type="tel" defaultValue={p.whatsapp ?? ''} maxLength={40} placeholder="5555 5555" className={campo} /></label>
            <label className={etiqueta}>Teléfono<input name="telefono" type="tel" defaultValue={p.telefono ?? ''} maxLength={40} className={campo} /></label>
            <label className={etiqueta}>Dirección de tu sucursal<input name="direccion" defaultValue={p.direccion ?? ''} maxLength={200} className={campo} /></label>
            <label className={etiqueta}>Redes<input name="redes" defaultValue={p.redes ?? ''} maxLength={120} placeholder="@tumarca" className={campo} /></label>
            <fieldset className="flex flex-col gap-2 text-sm"><legend className="mb-1.5 font-medium">Formas de entrega que ofreces</legend>
              <label className="flex items-center gap-2"><input type="checkbox" name="entrega" value="envio" defaultChecked={p.entrega.includes('envio')} /> Envío a domicilio</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="entrega" value="retiro" defaultChecked={p.entrega.includes('retiro')} /> Recoger en la sucursal</label>
            </fieldset>
            <div className="flex flex-col gap-2">
              <label className={etiqueta}>Imagen de portada<span className="text-xs font-normal text-muted-foreground">1600 × 600 px, horizontal. Aparece al inicio de tus catálogos.</span><input name="portada" type="file" accept="image/png,image/jpeg,image/webp" className={cn(campo, 'text-sm')} /></label>
              {p.portada_url && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="quitar_portada" /> Quitar la portada actual</label>}
            </div>
          </section>
          <div className={cn(tarjeta, 'sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3 p-3 shadow-lg md:bottom-4')}>
            <span className="text-sm text-muted-foreground">Los cambios se aplican al guardar.</span>
            <Enviar className={cn(boton, 'min-h-11 px-6')} cargando="Guardando…">Guardar mi marca</Enviar>
          </div>
        </form>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6" aria-label="Vista previa">
        <p className="text-sm font-semibold">Vista previa</p>
        <div style={temaCatalogo(cat)} className="overflow-hidden rounded-xl border border-border bg-[var(--fon)]">
          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-[var(--enc-b)] bg-[var(--enc)] px-4 py-2 text-[var(--enc-t)]">
            <Marca url={url(logos.logo_catalogo_id)} nombre={p.nombre} /><ShoppingBag className="h-5 w-5 shrink-0" />
          </div>
          <div className="p-4">
            {slogan && <p className="mb-3 text-xs text-[var(--fon-t)]">{slogan}</p>}
            <div className="overflow-hidden rounded-xl border border-[var(--bor)] bg-[var(--tar)] text-[var(--tar-t)]">
              <FotoMuestra muestra={muestra} logo={ma.activa ? url(logos.logo_marca_agua_id) : null} ma={ma} />
              <div className="p-3"><p className="text-sm font-semibold">{muestra?.nombre ?? 'Cadena de oro 18k'}</p><p className="mt-1 text-lg font-bold text-[var(--pre)]">{quetzales(muestra?.precio ?? 1250)}</p>
                <span className="mt-2 grid h-10 place-items-center rounded-lg bg-[var(--p)] text-sm font-semibold text-[var(--p-t)]">Agregar</span></div>
            </div>
          </div>
        </div>
        <div style={temaInterfaz(ui)} className="flex h-36 overflow-hidden rounded-xl border border-border bg-background text-foreground" aria-hidden>
          <div className="flex w-28 flex-col gap-2 bg-sidebar p-3 text-[11px] text-sidebar-foreground"><Marca url={url(logos.logo_id)} nombre={p.nombre} /><span className="rounded bg-sidebar-accent px-2 py-1 font-semibold">Piezas</span><span className="px-2 opacity-80">Ventas</span></div>
          <div className="flex-1 p-3"><p className="text-xs font-bold">Este portal</p><div className="mt-2 rounded-lg border border-border bg-card p-2 text-[11px] text-card-foreground">Vendido este mes<b className="block text-sm">Q 4,200.00</b></div><span className="mt-2 inline-block rounded-md bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">Registrar venta</span></div>
        </div>
      </aside>
    </div>
  )
}

function Enviar({ children, cargando, className }: { children: React.ReactNode; cargando: string; className: string }) {
  const { pending } = useFormStatus()
  return <button disabled={pending} className={className}>{pending ? cargando : children}</button>
}

function Marca({ url, nombre }: { url: string | null; nombre: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt={nombre} className="h-9 min-w-0 max-w-[70%] object-contain object-left" /> : <span className="truncate font-bold">{nombre}</span>
}

function Colores<T extends Record<string, string>>({ titulo, prefijo, campos, valor, cambiar, defecto }: {
  titulo: string; prefijo: string; campos: { clave: keyof T & string; etiqueta: string }[]; valor: T; cambiar: (v: T) => void; defecto: T
}) {
  const ajustado = contraste(valor.texto, valor.tarjetas) < 4.5
  return (
    <section className={cn(tarjeta, 'flex flex-col gap-4 p-4')}>
      <div className="flex items-center justify-between gap-3"><h2 className="font-bold">{titulo}</h2><button type="button" onClick={() => cambiar(defecto)} className="text-sm font-medium underline underline-offset-4">Restaurar</button></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {campos.map((c) => <Color key={c.clave} nombre={`${prefijo}_${c.clave}`} etiqueta={c.etiqueta} valor={valor[c.clave]} cambiar={(v) => cambiar({ ...valor, [c.clave]: v })} />)}
      </div>
      {ajustado && <p className="text-xs text-muted-foreground">El texto que elegiste casi no se distingue sobre las tarjetas: lo ajustamos para que se lea.</p>}
    </section>
  )
}

function Color({ nombre, etiqueta: t, valor, cambiar }: { nombre: string; etiqueta: string; valor: string; cambiar: (v: string) => void }) {
  const [texto, setTexto] = useState<string | null>(null)
  return (
    <div className="flex items-center gap-2.5">
      <input type="color" name={nombre} value={valor} onChange={(e) => { cambiar(e.target.value); setTexto(null) }} aria-label={t} className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent p-0.5" />
      <label className="min-w-0 text-sm font-medium">{t}
        <input value={texto ?? valor.toUpperCase()} onChange={(e) => { const v = e.target.value.trim(); setTexto(v); const h = v.startsWith('#') ? v : `#${v}`; if (esHex(h)) cambiar(h) }} onBlur={() => setTexto(null)} aria-label={`Código de ${t}`} maxLength={7} className="block w-full bg-transparent text-xs uppercase text-muted-foreground focus:outline-none" />
      </label>
    </div>
  )
}

/** Misma geometría que lib/marca-agua.ts, para que la vista previa coincida con la foto final. */
function FotoMuestra({ muestra, logo, ma }: { muestra: Muestra; logo: string | null; ma: MarcaAgua }) {
  const mosaico = ma.posicion === 'mosaico'
  const v = ma.posicion.startsWith('arriba') ? 'flex-start' : ma.posicion.startsWith('abajo') ? 'flex-end' : 'center'
  const h = ma.posicion.endsWith('izquierda') ? 'flex-start' : ma.posicion.endsWith('derecha') ? 'flex-end' : 'center'
  const capa: CSSProperties = mosaico
    ? { backgroundImage: `url("${logo}")`, backgroundSize: `${ma.tamano / 2}% auto`, backgroundRepeat: 'space', opacity: ma.opacidad / 100 }
    : { display: 'flex', alignItems: v, justifyContent: h, padding: '4%' }
  return (
    <div className="flex min-h-40 justify-center bg-white">
      <div className="relative w-fit">
        {muestra
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={muestra.foto} alt="" onError={(e) => { if (e.currentTarget.src !== muestra.original) e.currentTarget.src = muestra.original }} className="max-h-64 max-w-full" />
          : <div className="h-56 w-72 bg-[linear-gradient(135deg,#d9c7a4,#8b7350)]" />}
        {logo && <div className="absolute inset-0" style={capa}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {!mosaico && <img src={logo} alt="" style={{ width: `${ma.tamano}%`, opacity: ma.opacidad / 100 }} />}
        </div>}
      </div>
    </div>
  )
}
