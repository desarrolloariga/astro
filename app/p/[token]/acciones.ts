'use server'

import { createAdminClient } from '@/lib/supabase/admin'

export type Pedido = {
  cliente: { nombre: string; telefono: string; entrega: string; direccion: string; ciudad: string; notas: string }
  lineas: { id: number; cantidad: number }[]
  /** Campo trampa: las personas no lo ven. */
  sitio: string
}
export type ResultadoPedido = { ok: true; numero: number; total: number } | { ok: false; error: string }

/** Pedido del cliente final. Los precios y la disponibilidad los pone la base; del navegador solo salen ids y cantidades. */
export async function enviarPedido(token: string, p: Pedido): Promise<ResultadoPedido> {
  if (p.sitio) return { ok: false, error: 'No se pudo enviar el pedido' }
  const { data, error } = await createAdminClient().rpc('fn_proyecto_pedir', {
    p_token: token, p_cliente: p.cliente, p_lineas: p.lineas.map(({ id, cantidad }) => ({ id: Number(id), cantidad: Math.trunc(Number(cantidad)) })),
  })
  if (error) return { ok: false, error: error.code === 'P0001' ? error.message : 'No se pudo enviar el pedido. Inténtalo de nuevo.' }
  const r = data as { numero: number; total: number }
  return { ok: true, numero: r.numero, total: Number(r.total) }
}
