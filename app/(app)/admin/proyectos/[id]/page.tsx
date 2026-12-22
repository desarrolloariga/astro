import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { Store } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { tienePermiso } from '@/lib/permisos'
import { clasesCampo } from '@/lib/contabilidad-general'
import { quetzales } from '@/lib/proyecto'
import { BotonConfirmar } from '@/components/app/boton-confirmar'
import { Encabezado, EnlaceVolver, Mensajes } from '@/components/contabilidad/comunes'
import { actualizarProyecto, agregarCuenta, cambiarCuenta, liquidarProyecto } from '../acciones'

const etiqueta = 'flex flex-col gap-1 text-xs font-semibold'
const caja = 'flex flex-col gap-3 rounded-xl border border-border bg-card p-4'
const boton = 'rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90'
const fecha = (f: string) => new Date(f).toLocaleDateString('es-GT', { timeZone: 'America/Guatemala' })

type Venta = { id: number; numero: number; venta_id: number; cliente_nombre: string; entrega: string; total: number; total_ariga: number; estado: string; fecha_creacion: string; venta: { estado: string } }

export default async function ProyectoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  if (!(await tienePermiso('proyectos', 'gestionar'))) redirect('/inicio')
  const [{ id: idTexto }, sp, supabase] = await Promise.all([params, searchParams, createClient()])
  const id = Number(idTexto) || 0
  const [{ data: p }, { data: cuentas }, { data }, { data: responsables }] = await Promise.all([
    supabase.from('proyectos').select('id, nombre, activo, descuento_pct, responsable_id').eq('id', id).maybeSingle(),
    supabase.from('proyecto_usuarios').select('id, nombre, correo, rol, activo').eq('proyecto_id', id).order('id'),
    supabase.from('proyecto_ventas').select('id, numero, venta_id, cliente_nombre, entrega, total, total_ariga, estado, fecha_creacion, venta:ventas!inner ( estado )').eq('proyecto_id', id).order('fecha_creacion', { ascending: false }).limit(300),
    supabase.from('usuarios').select('id, nombre, roles!inner ( nombre )').eq('activo', true).in('roles.nombre', ['admin', 'coordinador', 'supervisor', 'asesor']).order('nombre'),
  ])
  if (!p) notFound()
  const clave = JSON.parse((await cookies()).get('proyecto_clave')?.value ?? 'null') as { correo: string; contrasena: string } | null
  const ventas = (data ?? []) as unknown as Venta[]
  const pendientes = ventas.filter((v) => v.venta.estado === 'registrada')
  const otras = ventas.filter((v) => v.venta.estado !== 'registrada')
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 md:px-6">
      <Encabezado icono={Store} titulo={p.nombre} descripcion="Datos, cuentas de acceso y cobro de las ventas del proyecto."><EnlaceVolver href="/admin/proyectos">← Proyectos</EnlaceVolver></Encabezado>
      <Mensajes ok={sp.ok} error={sp.error} />
      {clave && (
        <p className="rounded-lg border border-primary bg-accent px-4 py-3 text-sm">
          Contraseña temporal de <b>{clave.correo}</b>: <code className="select-all rounded bg-card px-2 py-0.5 text-base font-bold">{clave.contrasena}</code>
          <span className="block text-xs text-muted-foreground">Cópiala ahora: se muestra solo durante 2 minutos. Entra en «Iniciar desde un proyecto».</span>
        </p>
      )}

      <form action={actualizarProyecto} className={`${caja} sm:grid sm:grid-cols-3`}>
        <input type="hidden" name="id" value={id} />
        <label className={etiqueta}>Nombre<input name="nombre" required defaultValue={p.nombre} maxLength={120} className={clasesCampo} /></label>
        <label className={etiqueta}>Quién lo atiende en ARIGA<select name="responsable_id" defaultValue={p.responsable_id} className={clasesCampo}>{(responsables ?? []).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select></label>
        <label className={etiqueta}>Descuento sobre el precio de ARIGA (%)<input name="descuento" type="number" min={0} max={99.99} step="0.01" defaultValue={Number(p.descuento_pct)} className={clasesCampo} /></label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="activo" defaultChecked={p.activo} /> Activo (si lo apagas, no pueden entrar y sus catálogos dejan de abrir)</label>
        <button className={`${boton} justify-self-end`}>Guardar</button>
      </form>

      <section className={caja}>
        <h2 className="font-bold">Cuentas de acceso</h2>
        <ul className="divide-y divide-border text-sm">
          {(cuentas ?? []).map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className={u.activo ? '' : 'opacity-60'}><b>{u.nombre}</b> · {u.correo} <span className="text-muted-foreground">· {u.rol}{u.activo ? '' : ' · desactivada'}</span></span>
              <form action={cambiarCuenta} className="flex gap-3 text-xs font-semibold">
                <input type="hidden" name="id" value={id} /><input type="hidden" name="usuario" value={u.id} />
                <BotonConfirmar name="accion" value="contrasena" mensaje={`¿Generar una contraseña nueva para ${u.correo}? La actual dejará de funcionar.`} className="hover:underline">Nueva contraseña</BotonConfirmar>
                <button name="accion" value="estado" className="text-muted-foreground hover:underline">{u.activo ? 'Desactivar' : 'Activar'}</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={agregarCuenta} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
          <input type="hidden" name="id" value={id} />
          <label className={`${etiqueta} flex-1`}>Nombre<input name="usuario_nombre" required maxLength={120} className={clasesCampo} /></label>
          <label className={`${etiqueta} flex-1`}>Correo<input name="usuario_correo" type="email" required className={clasesCampo} /></label>
          <label className={etiqueta}>Acceso<select name="usuario_rol" className={clasesCampo}><option value="vendedor">Vendedor (sin marca ni precios)</option><option value="administrador">Administrador</option></select></label>
          <button className={boton}>Agregar cuenta</button>
        </form>
      </section>

      <section className={caja}>
        <h2 className="font-bold">Por cobrar · {quetzales(pendientes.reduce((s, v) => s + Number(v.total_ariga), 0))}</h2>
        {pendientes.length === 0 ? <p className="text-sm text-muted-foreground">El proyecto está al día.</p> : (
          <form action={liquidarProyecto} className="flex flex-col gap-3">
            <input type="hidden" name="id" value={id} />
            <ul className="divide-y divide-border text-sm">
              {pendientes.map((v) => (
                <li key={v.id}><label className="flex cursor-pointer items-center gap-3 py-2"><input type="checkbox" name="ventas" value={v.venta_id} defaultChecked /><span className="flex-1">Venta ASTRO #{v.venta_id} · {fecha(v.fecha_creacion)} · {v.entrega === 'ariga' ? 'ARIGA envía' : 'Entrega en sucursal'}</span><b className="tabular-nums">{quetzales(v.total_ariga)}</b></label></li>
              ))}
            </ul>
            <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
              <label className={etiqueta}>Forma de pago<select name="metodo" className={clasesCampo}><option value="transferencia">Transferencia</option><option value="deposito">Depósito</option></select></label>
              <label className={`${etiqueta} flex-1`}>Referencia<input name="referencia" required maxLength={80} className={clasesCampo} /></label>
              <BotonConfirmar mensaje="¿Registrar el pago de las ventas marcadas?" className={boton}>Registrar pago</BotonConfirmar>
            </div>
          </form>
        )}
      </section>

      {otras.length > 0 && (
        <section className={caja}>
          <h2 className="font-bold">Pagadas y anuladas</h2>
          <ul className="divide-y divide-border text-sm">{otras.map((v) => <li key={v.id} className="flex justify-between gap-2 py-2"><span>Venta ASTRO #{v.venta_id} · {fecha(v.fecha_creacion)}</span><span>{v.estado === 'anulada' ? 'Anulada' : 'Pagada'} · {quetzales(v.total_ariga)}</span></li>)}</ul>
        </section>
      )}
    </main>
  )
}
