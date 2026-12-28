import Link from 'next/link'
import { cn } from '@/lib/utils'
import { clasesCampo } from '@/lib/contabilidad-general'
import { ESTADOS, consulta, type Filtros, type Registrado } from '@/lib/embajadores-registrados'

export const RUTA_REGISTRADOS = '/admin/usuarios/registro/embajadores'
const etiqueta = 'flex flex-col gap-1 text-xs font-semibold'
const opciones = (filas: Registrado[], par: (r: Registrado) => [number | string | null, string]) =>
  [...new Map(filas.map(par).filter(([id]) => id) as [number | string, string][])].sort((a, b) => a[1].localeCompare(b[1], 'es'))

/** Pestañas y filtros que comparten la lista y el dashboard: al cambiar de vista se conservan. */
export function FiltrosRegistrados({ todos, f, vista }: { todos: Registrado[]; f: Filtros; vista: 'lista' | 'dashboard' }) {
  const ruta = { lista: RUTA_REGISTRADOS, dashboard: `${RUTA_REGISTRADOS}/analitica` }
  const q = consulta(f)
  return (
    <>
      <nav aria-label="Vista" className="flex gap-1 border-b border-border">
        {([['dashboard', 'Dashboard'], ['lista', 'Lista']] as const).map(([v, t]) => (
          <Link key={v} href={`${ruta[v]}${q ? `?${q}` : ''}`} aria-current={vista === v ? 'page' : undefined} className={cn('-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold', vista === v ? 'border-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>{t}</Link>
        ))}
      </nav>
      <form key={vista + q} className="grid items-end gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className={etiqueta}>Buscar<input name="q" defaultValue={f.q} placeholder="Nombre, correo o teléfono" className={clasesCampo} /></label>
        <label className={etiqueta}>Supervisora<select name="superior" defaultValue={f.superior || ''} className={clasesCampo}><option value="">Todas</option>{opciones(todos.filter((r) => r.estado !== 'otro'), (r) => [r.superiorId, r.superior]).map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
        <label className={etiqueta}>Departamento<select name="departamento" defaultValue={f.departamento} className={clasesCampo}><option value="">Todos</option>{opciones(todos, (r) => [r.departamento, r.departamento ?? '']).map(([id, n]) => <option key={id} value={id}>{n}</option>)}<option value="sin">Sin dato</option></select></label>
        <label className={etiqueta}>Formulario<select name="enlace" defaultValue={f.enlace || ''} className={clasesCampo}><option value="">Todos</option>{opciones(todos, (r) => [r.enlaceId, r.enlace]).map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
        <label className={etiqueta}>Estado<select name="estado" defaultValue={f.estado} className={clasesCampo}><option value="">Embajadores</option>{ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.etiqueta}</option>)}</select></label>
        <label className={etiqueta}>Desde<input type="date" name="desde" defaultValue={f.desde} className={clasesCampo} /></label>
        <label className={etiqueta}>Hasta<input type="date" name="hasta" defaultValue={f.hasta} className={clasesCampo} /></label>
        <span className="flex items-center gap-4"><button className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Filtrar</button>{q && <Link href={ruta[vista]} className="text-sm font-medium underline underline-offset-4">Limpiar</Link>}</span>
      </form>
    </>
  )
}
