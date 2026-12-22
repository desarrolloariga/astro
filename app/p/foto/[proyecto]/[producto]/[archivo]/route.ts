import type { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { descargar, fotoConMarca } from '@/lib/marca-agua'
import { leerMarcaAgua } from '@/lib/proyecto'

/**
 * Foto de una joya con la marca de agua del proyecto. La dirección lleva la
 * versión de la marca y de la foto (?v=), así que se guarda en caché para siempre.
 *   g=1 grande (1600 px)   d=1 descargar
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ proyecto: string; producto: string; archivo: string }> }) {
  const p = await params
  const proyectoId = Number(p.proyecto), productoId = Number(p.producto), n = Number(p.archivo.replace(/\.jpg$/, ''))
  if (![proyectoId, productoId, n].every((x) => Number.isInteger(x) && x >= 0)) return new Response('No encontrada', { status: 404 })
  const q = req.nextUrl.searchParams
  const admin = createAdminClient()
  const [{ data: proyecto }, { data: producto }] = await Promise.all([
    admin.from('proyectos').select('nombre, marca_agua, logo:proyecto_logos!proyectos_logo_marca_agua_id_fkey ( url )').eq('id', proyectoId).eq('activo', true).maybeSingle(),
    admin.from('productos').select('codigo, categorias!inner ( grupo ), producto_imagenes ( id, url, orden, es_principal )').eq('id', productoId).eq('activo', true).eq('categorias.grupo', 'joyeria').maybeSingle(),
  ])
  const fotos = ((producto?.producto_imagenes ?? []) as { id: number; url: string; orden: number; es_principal: boolean }[])
    .sort((a, b) => Number(b.es_principal) - Number(a.es_principal) || a.orden - b.orden || a.id - b.id)
  if (!proyecto || !fotos[n]) return new Response('No encontrada', { status: 404 })
  try {
    const logoUrl = (proyecto.logo as unknown as { url: string } | null)?.url
    const [foto, logo] = await Promise.all([descargar(fotos[n].url), logoUrl ? descargar(logoUrl) : null])
    const jpg = await fotoConMarca(foto, logo, leerMarcaAgua(proyecto.marca_agua), q.get('g') ? 1600 : 640)
    return new Response(new Uint8Array(jpg), {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
        ...(q.get('d') ? { 'Content-Disposition': `attachment; filename="${producto!.codigo.replace(/[^\w-]/g, '_')}-${n + 1}.jpg"` } : {}),
      },
    })
  } catch {
    return new Response('No se pudo preparar la foto', { status: 502 })
  }
}
