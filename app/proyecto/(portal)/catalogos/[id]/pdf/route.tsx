import { renderToBuffer } from '@react-pdf/renderer'
import { createAdminClient } from '@/lib/supabase/admin'
import { cargarPiezas, exigirProyecto } from '@/lib/proyecto-servidor'
import { descargar, fotoConMarca } from '@/lib/marca-agua'
import { CatalogoProyectoPdf } from '@/lib/pdf/catalogo-proyecto'

export const maxDuration = 60
const MAXIMO = 120

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { proyecto }] = await Promise.all([params, exigirProyecto()])
  const { data: c } = await createAdminClient().from('proyecto_catalogos').select('id, nombre').eq('id', Number(id) || 0).eq('proyecto_id', proyecto.id).maybeSingle()
  if (!c) return new Response('No encontrado', { status: 404 })
  const piezas = (await cargarPiezas(proyecto.id, { catalogoId: c.id })).slice(0, MAXIMO)
  if (!piezas.length) return new Response('Este catálogo no tiene piezas disponibles', { status: 404 })
  const leer = async (logoId: number | null) => {
    const url = proyecto.logos.find((l) => l.id === logoId)?.url
    return url ? descargar(url).catch(() => null) : null
  }
  const [logo, marca] = await Promise.all([leer(proyecto.logo_catalogo_id), leer(proyecto.logo_marca_agua_id)])
  const items: Parameters<typeof CatalogoProyectoPdf>[0]['items'] = []
  for (let i = 0; i < piezas.length; i += 10) {
    items.push(...(await Promise.all(piezas.slice(i, i + 10).map(async (pieza) => ({
      pieza,
      foto: pieza.fotos[0]
        ? await descargar(pieza.fotos[0]).then((f) => fotoConMarca(f, marca, proyecto.marca_agua, 700)).then((data) => ({ data, format: 'jpg' as const })).catch(() => null)
        : null,
    })))))
  }
  const pdf = await renderToBuffer(<CatalogoProyectoPdf proyecto={proyecto} titulo={c.nombre} logo={logo} items={items} />)
  return new Response(new Uint8Array(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${c.nombre.normalize('NFD').replace(/[^\w -]/g, '')}.pdf"` },
  })
}
