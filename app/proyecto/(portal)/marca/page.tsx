import { cargarPiezas, exigirAdminProyecto } from '@/lib/proyecto-servidor'
import { miniaturaDe } from '@/lib/imagenes'
import { Aviso, Titulo } from '@/components/proyecto/comunes'
import { EditorMarca } from '@/components/proyecto/editor-marca'

export default async function MarcaPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [sp, { proyecto }] = await Promise.all([searchParams, exigirAdminProyecto()])
  const muestra = (await cargarPiezas(proyecto.id)).find((p) => p.fotos[0])
  return (
    <div className="flex flex-col gap-5">
      <Titulo titulo="Mi marca" detalle="Tus logos y colores para este portal, tus catálogos y la marca de agua de las fotos." />
      <Aviso {...sp} />
      <EditorMarca proyecto={proyecto} muestra={muestra ? { nombre: muestra.nombre, precio: muestra.precio, foto: miniaturaDe(muestra.fotos[0]), original: muestra.fotos[0] } : null} />
    </div>
  )
}
