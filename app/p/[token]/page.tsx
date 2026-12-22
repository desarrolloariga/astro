import type { Metadata } from 'next'
import { after } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { cargarPiezas, catalogoPorToken } from '@/lib/proyecto-servidor'
import { fotoProyecto, temaCatalogo } from '@/lib/proyecto'
import { obtenerUrlBase } from '@/lib/url-publica'
import { CatalogoProyecto } from '@/components/proyecto/catalogo-publico'

type Props = { params: Promise<{ token: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await catalogoPorToken((await params).token)
  if (!r) return { title: 'Catálogo no disponible', robots: { index: false } }
  const { proyecto: p, catalogo: c } = r
  const base = await obtenerUrlBase()
  const [pieza] = c.tipo === 'pieza' ? await cargarPiezas(p.id, { catalogoId: c.id }) : []
  const logo = p.logos.find((l) => l.id === p.logo_catalogo_id)?.url
  const foto = pieza && fotoProyecto(p, pieza, 0, { grande: true })
  const imagen = foto ? base + foto : (p.portada_url ?? logo)
  const title = `${c.nombre} · ${p.nombre}`
  return {
    title, description: p.slogan ?? `Catálogo de ${p.nombre}`, robots: { index: false, follow: false }, manifest: null,
    icons: logo ? { icon: logo, apple: logo } : undefined,
    openGraph: { title, description: p.slogan ?? undefined, images: imagen ? [imagen] : undefined },
  }
}

export default async function CatalogoPage({ params }: Props) {
  const { token } = await params
  const r = await catalogoPorToken(token)
  if (!r) {
    return (
      <main className="grid min-h-svh place-items-center bg-[#F7F7F5] px-6 text-center text-black">
        <div className="max-w-sm"><h1 className="text-2xl font-bold">Catálogo no disponible</h1><p className="mt-2 text-neutral-600">El enlace venció o fue desactivado. Pide a la tienda que te comparta uno nuevo.</p></div>
      </main>
    )
  }
  const { proyecto: p, catalogo: c } = r
  const piezas = await cargarPiezas(p.id, { catalogoId: c.id })
  after(async () => { await createAdminClient().from('proyecto_catalogos').update({ visitas: c.visitas + 1 }).eq('id', c.id) })
  return (
    <div style={temaCatalogo(p.colores_catalogo)}>
      <CatalogoProyecto
        token={token} titulo={c.nombre} soloPieza={c.tipo === 'pieza'}
        tienda={{
          nombre: p.nombre, logo: p.logos.find((l) => l.id === p.logo_catalogo_id)?.url ?? null, portada: p.portada_url, slogan: p.slogan, anuncio: p.anuncio,
          telefono: p.telefono, whatsapp: p.whatsapp, direccion: p.direccion, redes: p.redes, entrega: p.entrega,
        }}
        // Al navegador solo va lo que el cliente puede ver: sin precio de ARIGA ni existencia exacta en piezas únicas.
        piezas={piezas.map((x) => ({
          id: x.id, codigo: x.codigo, nombre: x.nombre, descripcion: x.descripcion, categoria: x.categoria,
          detalles: [x.material, x.kilataje, x.piedras, x.peso_gramos ? `${x.peso_gramos} g` : null].filter(Boolean) as string[],
          precio: x.precio, max: Math.min(x.existencia, 20),
          fotos: x.fotos.map((_, i) => fotoProyecto(p, x, i)!), grandes: x.fotos.map((_, i) => fotoProyecto(p, x, i, { grande: true })!),
        }))}
      />
    </div>
  )
}
