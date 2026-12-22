import { createAdminClient } from '@/lib/supabase/admin'
import { cargarPiezas, exigirProyecto } from '@/lib/proyecto-servidor'
import { fotoProyecto, type LineaVenta } from '@/lib/proyecto'
import { Aviso, Titulo } from '@/components/proyecto/comunes'
import { FormularioVenta } from '@/components/proyecto/formulario-venta'

export default async function NuevaVentaPage({ searchParams }: { searchParams: Promise<{ pedido?: string; piezas?: string }> }) {
  const [sp, { proyecto }] = await Promise.all([searchParams, exigirProyecto()])
  const [piezas, { data: pedido }] = await Promise.all([
    cargarPiezas(proyecto.id),
    sp.pedido
      ? createAdminClient().from('proyecto_pedidos').select('*').eq('id', Number(sp.pedido) || 0).eq('proyecto_id', proyecto.id).eq('estado', 'pendiente').maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  const pedidas = (pedido?.lineas ?? []) as LineaVenta[]
  const elegidas = new Set((sp.piezas ?? '').split(',').map(Number))
  const lineas = pedido
    ? pedidas.flatMap((l) => { const p = piezas.find((x) => x.id === l.id); return p ? [{ id: l.id, cantidad: Math.min(l.cantidad, p.existencia), precio: Math.max(Number(l.precio), p.precio_ariga) }] : [] })
    : piezas.filter((p) => elegidas.has(p.id)).map((p) => ({ id: p.id, cantidad: 1, precio: p.precio }))
  const agotadas = pedidas.filter((l) => !piezas.some((p) => p.id === l.id))
  const error = sp.pedido && !pedido ? 'Ese pedido ya fue atendido.' : agotadas.length ? `Ya no están disponibles: ${agotadas.map((l) => l.nombre).join(', ')}. Avísale al cliente antes de confirmar.` : undefined
  return (
    <div className="flex flex-col gap-5">
      <Titulo titulo={pedido ? `Confirmar pedido #${pedido.numero}` : 'Registrar venta'} detalle="Al guardar, las piezas se descuentan al instante del inventario de ARIGA." />
      <Aviso error={error} />
      <FormularioVenta
        piezas={piezas.map((p) => ({ id: p.id, codigo: p.codigo, nombre: p.nombre, precio: p.precio, precio_ariga: p.precio_ariga, existencia: p.existencia, foto: fotoProyecto(proyecto, p) }))}
        iniciales={lineas} pedidoId={pedido?.id ?? null}
        cliente={{
          nombre: pedido?.cliente_nombre ?? '', telefono: pedido?.cliente_telefono ?? '', entrega: pedido?.entrega === 'envio' ? 'ariga' : 'sucursal',
          direccion: pedido?.direccion ?? '', ciudad: pedido?.ciudad ?? '', metodo_pago: 'Efectivo', notas: pedido?.notas ?? '',
        }}
      />
    </div>
  )
}
