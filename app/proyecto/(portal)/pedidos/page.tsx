import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { exigirProyecto } from '@/lib/proyecto-servidor'
import { enlaceWhatsapp, quetzales, type LineaVenta } from '@/lib/proyecto'
import { Aviso, Titulo, Vacio, boton, botonSuave, campo, fechaCorta, tarjeta } from '@/components/proyecto/comunes'
import { rechazarPedido } from '@/app/proyecto/acciones'

type Pedido = {
  id: number; numero: number; cliente_nombre: string; cliente_telefono: string; entrega: string; direccion: string | null; ciudad: string | null
  notas: string | null; lineas: LineaVenta[]; total: number; estado: 'pendiente' | 'confirmado' | 'rechazado'; motivo_rechazo: string | null; fecha_creacion: string
}

export default async function PedidosPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [sp, { proyecto }] = await Promise.all([searchParams, exigirProyecto()])
  const { data } = await createAdminClient().from('proyecto_pedidos').select('*').eq('proyecto_id', proyecto.id).order('fecha_creacion', { ascending: false }).limit(200)
  const pedidos = (data ?? []) as Pedido[]
  const pendientes = pedidos.filter((p) => p.estado === 'pendiente')
  const resueltos = pedidos.filter((p) => p.estado !== 'pendiente')
  return (
    <div className="flex flex-col gap-5">
      <Titulo titulo="Pedidos" detalle="Lo que tus clientes envían desde tus catálogos. Las piezas se descuentan hasta que confirmas la venta." />
      <Aviso {...sp} />
      {pendientes.length === 0 && <Vacio>No tienes pedidos por confirmar.</Vacio>}
      {pendientes.map((p) => (
        <article key={p.id} className={`${tarjeta} flex flex-col gap-3 p-4`}>
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-bold">Pedido #{p.numero} · {p.cliente_nombre}</h2>
              <p className="text-sm text-muted-foreground">{p.cliente_telefono} · {fechaCorta(p.fecha_creacion)} · {p.entrega === 'envio' ? `Envío a ${[p.direccion, p.ciudad].filter(Boolean).join(', ')}` : 'Recoge en la sucursal'}</p>
            </div>
            <p className="text-lg font-bold tabular-nums">{quetzales(p.total)}</p>
          </header>
          <ul className="divide-y divide-border border-y border-border text-sm">
            {p.lineas.map((l) => <li key={l.id} className="flex justify-between gap-3 py-2"><span>{l.cantidad > 1 && `${l.cantidad} × `}{l.nombre} <span className="text-muted-foreground">{l.codigo}</span></span><span className="tabular-nums">{quetzales(l.precio * l.cantidad)}</span></li>)}
          </ul>
          {p.notas && <p className="text-sm"><b>Nota:</b> {p.notas}</p>}
          <div className="flex flex-wrap gap-2">
            <Link href={`/proyecto/ventas/nueva?pedido=${p.id}`} className={boton}>Confirmar venta</Link>
            <a target="_blank" rel="noreferrer" href={enlaceWhatsapp(p.cliente_telefono, `Hola ${p.cliente_nombre.split(' ')[0]}, te escribe ${proyecto.nombre} por tu pedido #${p.numero}.`)} className={botonSuave}><MessageCircle className="h-4 w-4" /> Escribirle</a>
            <details className="relative">
              <summary className={`${botonSuave} cursor-pointer list-none`}>Rechazar</summary>
              <form action={rechazarPedido} className="mt-2 flex gap-2">
                <input type="hidden" name="id" value={p.id} />
                <input name="motivo" placeholder="Motivo (opcional)" maxLength={200} aria-label="Motivo" className={campo} />
                <button className={botonSuave}>Rechazar pedido</button>
              </form>
            </details>
          </div>
        </article>
      ))}
      {resueltos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-bold">Atendidos</h2>
          <ul className={`${tarjeta} divide-y divide-border text-sm`}>
            {resueltos.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-2 px-4 py-3">
                <span>#{p.numero} · {p.cliente_nombre} <span className="text-muted-foreground">· {fechaCorta(p.fecha_creacion)}{p.motivo_rechazo ? ` · ${p.motivo_rechazo}` : ''}</span></span>
                <span className="font-semibold">{p.estado === 'confirmado' ? 'Confirmado' : 'Rechazado'} · {quetzales(p.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
