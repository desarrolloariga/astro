import Link from 'next/link'
import { Receipt } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { exigirProyecto } from '@/lib/proyecto-servidor'
import { quetzales, type LineaVenta } from '@/lib/proyecto'
import { Aviso, Titulo, Vacio, boton, fechaCorta, tarjeta } from '@/components/proyecto/comunes'

type Venta = {
  id: number; numero: number; cliente_nombre: string; cliente_telefono: string | null; entrega: 'ariga' | 'sucursal'; direccion: string | null; ciudad: string | null
  metodo_pago: string | null; notas: string | null; lineas: LineaVenta[]; total: number; total_ariga: number; estado: string; fecha_creacion: string
  venta: { estado: string; pedidos: { estado: string; guia_envio: string | null }[] }
}
const ENVIO: Record<string, string> = { listo_para_despacho: 'Por preparar', en_preparacion: 'En preparación', despachado: 'En camino', entregado: 'Entregada' }

export default async function VentasPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const [sp, { proyecto }] = await Promise.all([searchParams, exigirProyecto()])
  const { data } = await createAdminClient().from('proyecto_ventas')
    .select('*, venta:ventas!inner ( estado, pedidos ( estado, guia_envio ) )').eq('proyecto_id', proyecto.id).order('fecha_creacion', { ascending: false }).limit(300)
  const ventas = (data ?? []) as unknown as Venta[]
  return (
    <div className="flex flex-col gap-5">
      <Titulo titulo="Ventas" detalle="Cada venta descuenta la pieza del inventario de ARIGA y suma a lo que le debes.">
        <Link href="/proyecto/ventas/nueva" className={boton}><Receipt className="h-4 w-4" /> Registrar venta</Link>
      </Titulo>
      <Aviso {...sp} />
      {ventas.length === 0 ? <Vacio>Aún no registras ventas.</Vacio> : (
        <ul className="flex flex-col gap-3">
          {ventas.map((v) => {
            const envio = v.venta.pedidos[0]
            return (
              <li key={v.id} className={`${tarjeta} ${v.estado === 'anulada' ? 'opacity-60' : ''}`}>
                <details>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 p-4">
                    <span>
                      <span className="font-semibold">#{v.numero} · {v.cliente_nombre}</span>
                      <span className="block text-xs text-muted-foreground">{fechaCorta(v.fecha_creacion)} · {v.estado === 'anulada' ? 'Anulada' : v.entrega === 'ariga' ? `ARIGA envía · ${ENVIO[envio?.estado] ?? 'Por preparar'}` : 'Entrega en sucursal'}</span>
                    </span>
                    <span className="text-right">
                      <span className="font-bold tabular-nums">{quetzales(v.total)}</span>
                      {v.estado !== 'anulada' && <span className="block text-xs text-muted-foreground">Ganas {quetzales(v.total - v.total_ariga)}{v.venta.estado === 'pagada' ? ' · pagada a ARIGA' : ''}</span>}
                    </span>
                  </summary>
                  <div className="flex flex-col gap-2 border-t border-border p-4 text-sm">
                    {v.lineas.map((l) => <p key={l.id} className="flex justify-between gap-3"><span>{l.cantidad > 1 && `${l.cantidad} × `}{l.nombre} <span className="text-muted-foreground">{l.codigo}</span></span><span className="tabular-nums">{quetzales(l.precio * l.cantidad)}</span></p>)}
                    <p className="border-t border-border pt-2 text-muted-foreground">
                      Para ARIGA: {quetzales(v.total_ariga)}{v.metodo_pago ? ` · Pagó con ${v.metodo_pago}` : ''}{v.cliente_telefono ? ` · Tel. ${v.cliente_telefono}` : ''}
                      {v.direccion ? ` · ${v.direccion}, ${v.ciudad}` : ''}{envio?.guia_envio ? ` · Guía ${envio.guia_envio}` : ''}{v.notas ? ` · ${v.notas}` : ''}
                    </p>
                    {v.estado !== 'anulada' && <p className="text-xs text-muted-foreground">¿Hay que anularla? Pídelo a tu contacto en ARIGA: la pieza vuelve al inventario.</p>}
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
