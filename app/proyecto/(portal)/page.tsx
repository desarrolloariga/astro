import Link from 'next/link'
import { ClipboardList, Gem, Receipt, Share2 } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { cargarPiezas, exigirProyecto } from '@/lib/proyecto-servidor'
import { quetzales } from '@/lib/proyecto'
import { Aviso, Titulo, boton, botonSuave, tarjeta } from '@/components/proyecto/comunes'

export default async function InicioProyecto({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [sp, { proyecto, usuario }] = await Promise.all([searchParams, exigirProyecto()])
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' })
  const admin = createAdminClient()
  const [piezas, { data: ventas }, { count: pedidos }, { data: saldo }] = await Promise.all([
    cargarPiezas(proyecto.id),
    admin.from('proyecto_ventas').select('total, total_ariga').eq('proyecto_id', proyecto.id).eq('estado', 'confirmada').gte('fecha_creacion', `${hoy.slice(0, 7)}-01T00:00:00-06:00`),
    admin.from('proyecto_pedidos').select('id', { count: 'exact', head: true }).eq('proyecto_id', proyecto.id).eq('estado', 'pendiente'),
    admin.from('ventas').select('total').eq('proyecto_id', proyecto.id).eq('estado', 'registrada'),
  ])
  const vendido = (ventas ?? []).reduce((s, v) => s + Number(v.total), 0)
  const costo = (ventas ?? []).reduce((s, v) => s + Number(v.total_ariga), 0)
  const cifras = [
    { e: 'Vendido este mes', v: quetzales(vendido) },
    { e: 'Tu ganancia este mes', v: quetzales(vendido - costo) },
    { e: 'Por pagar a ARIGA', v: quetzales((saldo ?? []).reduce((s, v) => s + Number(v.total), 0)) },
    { e: 'Piezas disponibles', v: piezas.length.toLocaleString('en-US') },
  ]
  const sinLogo = !proyecto.logos.length && usuario.rol === 'administrador'
  return (
    <div className="flex flex-col gap-6">
      <Titulo titulo={`Hola, ${usuario.nombre.split(' ')[0]}`}>
        <Link href="/proyecto/ventas/nueva" className={boton}><Receipt className="h-4 w-4" /> Registrar venta</Link>
      </Titulo>
      <Aviso {...sp} />
      {sinLogo && (
        <div className={`${tarjeta} flex flex-wrap items-center justify-between gap-3 p-4`}>
          <p className="text-sm"><b>Empieza por tu marca.</b> Sube tu logo y elige tus colores: se aplican a este portal, a tus catálogos y a las fotos.</p>
          <Link href="/proyecto/marca" className={boton}>Configurar mi marca</Link>
        </div>
      )}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map((c) => (
          <div key={c.e} className={`${tarjeta} px-4 py-3.5`}>
            <dt className="text-xs text-muted-foreground">{c.e}</dt>
            <dd className="mt-1 text-xl font-bold tabular-nums md:text-2xl">{c.v}</dd>
          </div>
        ))}
      </dl>
      {!!pedidos && (
        <Link href="/proyecto/pedidos" className={`${tarjeta} flex items-center gap-3 p-4 font-semibold hover:bg-secondary`}>
          <ClipboardList className="h-5 w-5 text-primary" /> {pedidos === 1 ? 'Tienes 1 pedido por confirmar' : `Tienes ${pedidos} pedidos por confirmar`}
        </Link>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/proyecto/piezas" className={botonSuave}><Gem className="h-4 w-4" /> Ver piezas y descargar fotos</Link>
        <Link href="/proyecto/catalogos" className={botonSuave}><Share2 className="h-4 w-4" /> Crear un catálogo</Link>
      </div>
    </div>
  )
}
