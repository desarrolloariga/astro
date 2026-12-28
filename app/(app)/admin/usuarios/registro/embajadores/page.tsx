import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Download, MessageCircle, Users } from 'lucide-react'
import { tienePermiso } from '@/lib/permisos'
import { cn } from '@/lib/utils'
import { clasesCampo } from '@/lib/contabilidad-general'
import { enlaceWhatsapp } from '@/lib/proyecto'
import { ESTADOS, cargarRegistrados, consulta, diaGuatemala, etiquetaEstado, filtrar, leerFiltros, type Registrado } from '@/lib/embajadores-registrados'
import { Encabezado, EnlaceVolver } from '@/components/contabilidad/comunes'

export const metadata = { title: 'Embajadores registrados — ASTRO' }

const RUTA = '/admin/usuarios/registro/embajadores'
const etiqueta = 'flex flex-col gap-1 text-xs font-semibold'
const fechaHora = (f: string) => new Date(f).toLocaleString('es-GT', { timeZone: 'America/Guatemala', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

function contar(filas: Registrado[], clave: (r: Registrado) => [number, string]) {
  const m = new Map<number, { nombre: string; n: number }>()
  for (const r of filas) { const [id, nombre] = clave(r); m.set(id, { nombre, n: (m.get(id)?.n ?? 0) + 1 }) }
  return [...m].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'))
}

export default async function EmbajadoresRegistradosPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!(await tienePermiso('usuarios', 'crear'))) redirect('/inicio')
  const [f, todos] = await Promise.all([searchParams.then(leerFiltros), cargarRegistrados()])
  const filas = filtrar(todos, f)
  // El resumen respeta los demás filtros, para poder saltar de una supervisora a otra.
  const porSuperior = contar(filtrar(todos, { ...f, superior: 0 }), (r) => [r.superiorId ?? 0, r.superior])
  const superiores = contar(todos.filter((r) => r.estado !== 'otro'), (r) => [r.superiorId ?? 0, r.superior]).filter((s) => s.id)
  const enlaces = contar(todos, (r) => [r.enlaceId, r.enlace])
  const hoy = diaGuatemala(new Date().toISOString())
  const hace7 = diaGuatemala(new Date(Date.now() - 6 * 864e5).toISOString())
  const hayFiltros = !!consulta(f)
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-8 md:px-6">
      <Encabezado icono={Users} titulo="Embajadores registrados" descripcion="Todas las personas que crearon su cuenta desde los formularios públicos, con su fecha de registro y su supervisora.">
        <EnlaceVolver href="/admin/usuarios/registro">← Formularios</EnlaceVolver>
        <a href={`${RUTA}/exportar?${consulta(f)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Download className="h-4 w-4" /> Descargar Excel</a>
      </Encabezado>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [hayFiltros ? 'Con estos filtros' : 'Registrados', filas.length],
          ['Hoy', filas.filter((r) => diaGuatemala(r.registro) === hoy).length],
          ['Últimos 7 días', filas.filter((r) => diaGuatemala(r.registro) >= hace7).length],
          ['Nunca han entrado', filas.filter((r) => !r.ultimoIngreso).length],
        ].map(([e, v]) => <div key={e} className="rounded-xl border border-border bg-card px-4 py-3"><dt className="text-xs text-muted-foreground">{e}</dt><dd className="text-2xl font-bold tabular-nums">{v}</dd></div>)}
      </dl>

      {porSuperior.length > 0 && (
        <nav aria-label="Por supervisora" className="flex flex-wrap gap-2">
          {porSuperior.map((s) => {
            const activa = !!s.id && f.superior === s.id
            const clase = cn('rounded-full border px-3 py-1.5 text-sm', activa ? 'border-primary bg-primary font-semibold text-primary-foreground' : 'border-border bg-card')
            const texto = <>{s.nombre} <b className="tabular-nums">{s.n}</b></>
            return s.id ? <Link key={s.id} href={`${RUTA}?${consulta({ ...f, superior: activa ? 0 : s.id })}`} aria-current={activa || undefined} className={cn(clase, !activa && 'hover:bg-secondary')}>{texto}</Link> : <span key={0} className={clase}>{texto}</span>
          })}
        </nav>
      )}

      <form className="grid items-end gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3 lg:grid-cols-[2fr_1.5fr_1.2fr_1.2fr_1fr_1fr_auto]">
        <label className={etiqueta}>Buscar<input name="q" defaultValue={f.q} placeholder="Nombre, correo o teléfono" className={clasesCampo} /></label>
        <label className={etiqueta}>Supervisora<select name="superior" defaultValue={f.superior || ''} className={clasesCampo}><option value="">Todas</option>{superiores.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></label>
        <label className={etiqueta}>Formulario<select name="enlace" defaultValue={f.enlace || ''} className={clasesCampo}><option value="">Todos</option>{enlaces.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></label>
        <label className={etiqueta}>Estado<select name="estado" defaultValue={f.estado} className={clasesCampo}><option value="">Embajadores</option>{ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.etiqueta}</option>)}</select></label>
        <label className={etiqueta}>Desde<input type="date" name="desde" defaultValue={f.desde} className={clasesCampo} /></label>
        <label className={etiqueta}>Hasta<input type="date" name="hasta" defaultValue={f.hasta} className={clasesCampo} /></label>
        <span className="flex items-center gap-3"><button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Filtrar</button>{hayFiltros && <Link href={RUTA} className="text-sm font-medium underline underline-offset-4">Limpiar</Link>}</span>
      </form>

      {filas.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">{todos.length ? 'Nadie coincide con estos filtros.' : 'Aún nadie se ha registrado. Comparte un formulario para empezar.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground"><tr>{['Embajador', 'Fecha de registro', 'Supervisora', 'WhatsApp', 'Tipo', 'Estado', 'Formulario', 'Último ingreso'].map((t) => <th key={t} className="whitespace-nowrap px-4 py-3 font-semibold">{t}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {filas.map((r) => (
                <tr key={r.id} className="hover:bg-secondary/50">
                  <td className="px-4 py-2.5"><Link href={`/admin/usuarios/${r.id}`} className="font-semibold hover:underline">{r.nombre}</Link><span className="block text-xs text-muted-foreground">{r.correo}</span></td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{fechaHora(r.registro)}</td>
                  <td className="px-4 py-2.5">{r.superior}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{r.telefono ? <a href={enlaceWhatsapp(r.telefono, `Hola ${r.nombre.split(' ')[0]}, te saludamos de ASTRO.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:underline"><MessageCircle className="h-3.5 w-3.5 text-primary" />{r.telefono}</a> : '—'}</td>
                  <td className="px-4 py-2.5">{r.tipo ?? '—'}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{etiquetaEstado(r.estado)}</td>
                  <td className="px-4 py-2.5">{r.enlace}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 tabular-nums">{r.ultimoIngreso ? fechaHora(r.ultimoIngreso) : <span className="text-muted-foreground">Nunca</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
