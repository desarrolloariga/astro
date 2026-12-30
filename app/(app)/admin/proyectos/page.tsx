import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Store } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { tienePermiso } from '@/lib/permisos'
import { clasesCampo } from '@/lib/contabilidad-general'
import { opcionesProyecto, quetzales } from '@/lib/proyecto'
import { obtenerUsuarioActual } from '@/lib/usuario'
import { Encabezado, Mensajes } from '@/components/contabilidad/comunes'
import { ClaveTemporal } from '@/components/proyecto/clave-temporal'
import { crearProyecto, darAccesoVarios } from './acciones'

export const metadata = { title: 'Proyectos externos — ASTRO' }

const etiqueta = 'flex flex-col gap-1 text-xs font-semibold'

export default async function ProyectosPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  if (!(await tienePermiso('proyectos', 'gestionar'))) redirect('/inicio')
  const supabase = await createClient()
  const [sp, yo, { data, error }, { data: responsables }, { data: ventas }, { data: accesos }] = await Promise.all([
    searchParams, obtenerUsuarioActual(),
    supabase.from('proyectos').select('id, nombre, activo, descuento_pct, responsable:usuarios!proyectos_responsable_id_fkey ( nombre )').order('nombre'),
    supabase.from('usuarios').select('id, nombre, roles!inner ( nombre )').eq('activo', true).in('roles.nombre', ['admin', 'coordinador', 'supervisor', 'asesor']).order('nombre'),
    supabase.from('ventas').select('proyecto_id, total').eq('canal', 'proyecto').eq('estado', 'registrada'),
    supabase.from('proyecto_usuarios').select('proyecto_id, nombre, correo').eq('activo', true).order('id'),
  ])
  const proyectos = (data ?? []) as unknown as { id: number; nombre: string; activo: boolean; descuento_pct: number; responsable: { nombre: string } | null }[]
  const saldo = new Map<number, number>()
  for (const v of ventas ?? []) saldo.set(v.proyecto_id, (saldo.get(v.proyecto_id) ?? 0) + Number(v.total))
  const cuentas = new Map<string, { nombre: string; correo: string; proyectos: number }>()
  for (const a of accesos ?? []) cuentas.set(a.correo, { nombre: a.nombre, correo: a.correo, proyectos: (cuentas.get(a.correo)?.proyectos ?? 0) + 1 })
  // Quien ya maneja varios proyectos se propone para el siguiente.
  const habitual = [...cuentas.values()].filter((c) => c.proyectos > 1).sort((a, b) => b.proyectos - a.proyectos)[0]
  const opciones = opcionesProyecto(proyectos)
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 md:px-6">
      <Encabezado icono={Store} titulo="Proyectos externos" descripcion="Sucursales externas que ARIGA surte de joyería. Entran por «Iniciar desde un proyecto», venden con su marca y cada venta descuenta el inventario." />
      <Mensajes ok={sp.ok} error={sp.error ?? (error ? 'Falta correr la migración 045 en Supabase' : undefined)} />
      <ClaveTemporal />
      <datalist id="cuentas-proyecto">{[...cuentas.values()].map((c) => <option key={c.correo} value={c.correo}>{c.nombre}</option>)}</datalist>
      <details className="rounded-xl border border-primary/40 bg-card" open={!proyectos.length}>
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Crear proyecto</summary>
        <form action={crearProyecto} className="grid gap-3 border-t border-border p-4 sm:grid-cols-3">
          <label className={etiqueta}>Nombre del proyecto<input name="nombre" required maxLength={120} className={clasesCampo} /></label>
          <label className={etiqueta}>Quién lo atiende en ARIGA
            <select name="responsable_id" defaultValue={yo.id} className={clasesCampo}>{(responsables ?? []).map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select>
          </label>
          <label className={etiqueta}>Descuento sobre el precio de ARIGA (%)<input name="descuento" type="number" min={0} max={99.99} step="0.01" defaultValue={0} className={clasesCampo} /></label>
          <label className={etiqueta}>Nombre de su administrador<input name="usuario_nombre" defaultValue={habitual?.nombre} required maxLength={120} className={clasesCampo} /></label>
          <label className={etiqueta}>Correo para entrar<input name="usuario_correo" type="email" list="cuentas-proyecto" defaultValue={habitual?.correo} required className={clasesCampo} /><span className="font-normal text-muted-foreground">Puede ser el mismo de otros proyectos.</span></label>
          <button className="self-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Crear proyecto y cuenta</button>
        </form>
      </details>
      {proyectos.length > 0 && (
        <details className="rounded-xl border border-border bg-card">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Un solo correo para varios proyectos</summary>
          <form action={darAccesoVarios} className="grid gap-3 border-t border-border p-4 sm:grid-cols-3">
            <p className="text-sm text-muted-foreground sm:col-span-3">La persona entra con un correo y una contraseña, y elige el proyecto. Si el correo ya tiene cuenta, conserva su contraseña.</p>
            <label className={etiqueta}>Correo<input name="usuario_correo" type="email" list="cuentas-proyecto" required className={clasesCampo} /></label>
            <label className={etiqueta}>Nombre<input name="usuario_nombre" required maxLength={120} className={clasesCampo} /></label>
            <label className={etiqueta}>Acceso<select name="usuario_rol" className={clasesCampo}><option value="administrador">Administrador</option><option value="vendedor">Vendedor (sin marca ni precios)</option></select></label>
            <fieldset className="grid gap-2 text-sm sm:col-span-3 sm:grid-cols-3">
              <legend className="mb-2 text-xs font-semibold">Proyectos</legend>
              {opciones.map((o) => <label key={o.id} className="flex items-center gap-2"><input type="checkbox" name="proyectos" value={o.id} defaultChecked /> {o.nombre}</label>)}
            </fieldset>
            <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:justify-self-start">Dar acceso</button>
          </form>
        </details>
      )}
      {proyectos.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {proyectos.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/proyectos/${p.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-secondary">
                <span><b>{opciones.find((o) => o.id === p.id)?.nombre}</b>{!p.activo && <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">Inactivo</span>}<span className="block text-xs text-muted-foreground">Atiende {p.responsable?.nombre ?? '—'} · descuento {Number(p.descuento_pct)}%</span><span className="block text-xs text-muted-foreground">{(accesos ?? []).filter((a) => a.proyecto_id === p.id).map((a) => a.correo).join(' · ') || 'Sin cuenta de acceso'}</span></span>
                <span className="text-right text-sm"><span className="block text-xs text-muted-foreground">Por cobrar</span><b className="tabular-nums">{quetzales(saldo.get(p.id) ?? 0)}</b></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
