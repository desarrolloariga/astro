import { cargarPiezas, exigirProyecto } from '@/lib/proyecto-servidor'
import { fotoProyecto } from '@/lib/proyecto'
import { Aviso, Titulo } from '@/components/proyecto/comunes'
import { ListaPiezas } from '@/components/proyecto/lista-piezas'

export default async function PiezasPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [sp, { proyecto, usuario }] = await Promise.all([searchParams, exigirProyecto()])
  const piezas = await cargarPiezas(proyecto.id)
  return (
    <div className="flex flex-col gap-5">
      <Titulo titulo="Piezas" detalle="La joyería disponible en ARIGA, en tiempo real. Las fotos ya llevan tu marca de agua." />
      <Aviso {...sp} />
      <ListaPiezas
        piezas={piezas.map(({ descripcion: _d, ...p }) => ({
          ...p, fotos: p.fotos.map((_, i) => fotoProyecto(proyecto, p, i)!), descargas: p.fotos.map((_, i) => fotoProyecto(proyecto, p, i, { descargar: true })!),
        }))}
        margen={proyecto.margen_pct} esAdmin={usuario.rol === 'administrador'} proyecto={proyecto.nombre}
      />
    </div>
  )
}
