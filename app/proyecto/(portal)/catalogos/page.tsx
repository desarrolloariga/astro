import Link from 'next/link'
import { ExternalLink, FileDown, MessageCircle } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { cargarPiezas, exigirProyecto, type Catalogo } from '@/lib/proyecto-servidor'
import { enlaceWhatsapp } from '@/lib/proyecto'
import { obtenerUrlBase } from '@/lib/url-publica'
import { CopyButton } from '@/components/app/copy-button'
import { Aviso, Titulo, Vacio, boton, botonSuave, campo, etiqueta, fechaCorta, tarjeta } from '@/components/proyecto/comunes'
import { alternarCatalogo, crearCatalogo } from '@/app/proyecto/acciones'

export default async function CatalogosPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [sp, { proyecto }, base] = await Promise.all([searchParams, exigirProyecto(), obtenerUrlBase()])
  const [piezas, { data }] = await Promise.all([
    cargarPiezas(proyecto.id),
    createAdminClient().from('proyecto_catalogos').select('*').eq('proyecto_id', proyecto.id).order('fecha_creacion', { ascending: false }).limit(200),
  ])
  const catalogos = (data ?? []) as Catalogo[]
  const categorias = [...new Map(piezas.map((p) => [p.categoria_id, p.categoria]))].sort((a, b) => a[1].localeCompare(b[1]))
  const nombres = new Map(categorias)
  const cantidad = (c: Catalogo) => piezas.filter((p) => !p.oculta && (c.tipo === 'completo' || (c.tipo === 'categorias' ? c.categorias_ids.includes(p.categoria_id) : c.productos_ids.includes(p.id)))).length
  const incluye = (c: Catalogo) => c.tipo === 'completo' ? 'Todas tus piezas' : c.tipo === 'categorias' ? c.categorias_ids.map((i) => nombres.get(i) ?? 'Sin piezas').join(', ') : c.tipo === 'pieza' ? 'Una pieza' : 'Selección'
  return (
    <div className="flex flex-col gap-5">
      <Titulo titulo="Catálogos" detalle="Cada catálogo es un enlace con tu logo y tus colores. Tus clientes lo abren sin registrarse y te envían su pedido." />
      <Aviso {...sp} />
      <form action={crearCatalogo} className={`${tarjeta} grid gap-4 p-4 md:grid-cols-2`}>
        <h2 className="text-base font-bold md:col-span-2">Crear catálogo</h2>
        <label className={etiqueta}>Nombre<input name="nombre" required maxLength={80} placeholder="Ej. Colección Navidad" className={campo} /></label>
        <label className={etiqueta}>Vence (opcional)<input name="vence" type="date" className={campo} /></label>
        <fieldset className="flex flex-col gap-2 text-sm md:col-span-2">
          <legend className="mb-1 font-medium">¿Qué incluye?</legend>
          <label className="flex items-center gap-2"><input type="radio" name="tipo" value="completo" defaultChecked /> Todas las piezas disponibles</label>
          <label className="flex items-center gap-2"><input type="radio" name="tipo" value="categorias" /> Solo estas categorías:</label>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pl-6">
            {categorias.map(([id, n]) => <label key={id} className="flex items-center gap-1.5"><input type="checkbox" name="categorias" value={id} /> {n}</label>)}
          </div>
          <p className="text-xs text-muted-foreground">Para elegir pieza por pieza, márcalas en <Link href="/proyecto/piezas" className="font-semibold underline">Piezas</Link> y toca «Catálogo».</p>
        </fieldset>
        <button className={`${boton} md:justify-self-start`}>Crear catálogo</button>
      </form>

      {catalogos.length === 0 ? <Vacio>Aún no tienes catálogos. Crea el primero arriba.</Vacio> : (
        <ul className="flex flex-col gap-3">
          {catalogos.map((c) => {
            const url = `${base}/p/${c.token}`
            const vencido = !!c.vence && new Date(c.vence) <= new Date()
            const abre = c.activo && !vencido
            return (
              <li key={c.id} className={`${tarjeta} flex flex-wrap items-center gap-x-4 gap-y-3 p-4 ${abre ? '' : 'opacity-70'}`}>
                <div className="min-w-52 flex-1">
                  <p className="font-semibold">{c.nombre}{!abre && <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">{vencido ? 'Vencido' : 'Desactivado'}</span>}</p>
                  <p className="text-xs text-muted-foreground">{incluye(c)} · {cantidad(c)} disponibles · {c.visitas} visitas · {fechaCorta(c.fecha_creacion)}{c.vence && !vencido ? ` · vence ${fechaCorta(c.vence)}` : ''}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {abre && <>
                    <CopyButton texto={url} className="min-h-10 text-sm" />
                    <a className={botonSuave} target="_blank" rel="noreferrer" href={enlaceWhatsapp(null, `${proyecto.nombre} · ${c.nombre}\n${url}`)}><MessageCircle className="h-4 w-4" /> Enviar</a>
                    <a className={botonSuave} href={`/proyecto/catalogos/${c.id}/pdf`} download><FileDown className="h-4 w-4" /> PDF</a>
                    <a className={botonSuave} target="_blank" rel="noreferrer" href={`/p/${c.token}`}><ExternalLink className="h-4 w-4" /> Ver</a>
                  </>}
                  {!vencido && (
                    <form action={alternarCatalogo}>
                      <input type="hidden" name="id" value={c.id} /><input type="hidden" name="activo" value={c.activo ? 'no' : 'si'} />
                      <button className="min-h-10 px-2 text-sm font-medium underline underline-offset-4">{c.activo ? 'Desactivar' : 'Activar'}</button>
                    </form>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
