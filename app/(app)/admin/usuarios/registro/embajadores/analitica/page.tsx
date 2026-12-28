import { redirect } from 'next/navigation'
import { BarChart3 } from 'lucide-react'
import { DEPARTAMENTOS } from '@/lib/departamentos'
import { accesoRegistrados, cargarRegistrados, diaGuatemala, filtrar, leerFiltros } from '@/lib/embajadores-registrados'
import { agrupar, largo, porDiaSemana, porHora, serie } from '@/lib/analitica-registros'
import { Encabezado, EnlaceVolver } from '@/components/contabilidad/comunes'
import { FiltrosRegistrados } from '@/components/registro/filtros-registrados'
import { Columnas, Panel, Ranking } from '@/components/registro/graficas'
import { MapaRegistros } from '@/components/registro/mapa-registros'

export const metadata = { title: 'Dashboard de embajadores — ASTRO' }

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const uno = (n: number) => n.toLocaleString('es-GT', { maximumFractionDigits: 1 })

export default async function AnaliticaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { puede, administra } = await accesoRegistrados()
  if (!puede) redirect('/inicio')
  const [f, todos] = await Promise.all([searchParams.then(leerFiltros), cargarRegistrados()])
  const filas = filtrar(todos, f)
  const total = filas.length
  const dia = (n: number) => diaGuatemala(new Date(Date.now() - n * 864e5).toISOString())
  const entre = (a: string, b: string) => filas.filter((r) => { const d = diaGuatemala(r.registro); return d >= a && d <= b }).length
  const semana = entre(dia(6), dia(0)), previa = entre(dia(13), dia(7))
  const s = serie(filas, f)
  const mejor = agrupar(filas, (r) => diaGuatemala(r.registro))[0]
  const entraron = filas.filter((r) => r.ultimoIngreso).length
  const supervisoras = agrupar(filas, (r) => r.superior)
  const ubicados = filas.filter((r) => r.departamento)
  const departamentos = agrupar(ubicados, (r) => r.departamento!)
  const municipios = agrupar(filas.filter((r) => r.municipio), (r) => `${r.municipio}, ${r.departamento ?? 'sin departamento'}`)
  const puntos = departamentos.flatMap((d) => { const c = DEPARTAMENTOS.find((x) => x.nombre === d.nombre); return c ? [{ ...c, n: d.n }] : [] })
  const formularios = agrupar(filas, (r) => r.enlace)
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-8 md:px-6">
      <Encabezado icono={BarChart3} titulo="Embajadores registrados" descripcion="Cuántos se registran, con quién, de dónde vienen y cuántos ya entraron a la app.">
        {administra && <EnlaceVolver href="/admin/usuarios/registro">← Formularios</EnlaceVolver>}
      </Encabezado>
      <FiltrosRegistrados todos={todos} f={f} vista="dashboard" />

      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-14 text-center text-sm text-muted-foreground">{todos.length ? 'Nadie coincide con estos filtros.' : 'Aún nadie se ha registrado. Comparte un formulario para empezar.'}</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { e: 'Registrados', v: total, d: `${uno(total / Math.max(1, s.dias))} por día en promedio` },
              { e: 'Últimos 7 días', v: semana, d: `${previa} en los 7 días anteriores` },
              { e: 'Mejor día', v: mejor.n, d: largo(mejor.nombre) },
              { e: 'Ya entraron a la app', v: `${pct(entraron, total)}%`, d: `${entraron} de ${total}` },
            ].map((k) => <div key={k.e} className="rounded-xl border border-border bg-card px-4 py-3.5"><dt className="text-sm text-muted-foreground">{k.e}</dt><dd className="mt-0.5 text-3xl font-bold tabular-nums">{k.v}</dd><dd className="text-xs text-muted-foreground">{k.d}</dd></div>)}
          </dl>

          <Panel titulo={s.porSemana ? 'Registros por semana' : 'Registros por día'}>
            <Columnas barras={s.barras} etiquetas={8} nombre="Registros en el tiempo" />
            <details className="text-sm">
              <summary className="cursor-pointer font-medium text-muted-foreground">Ver en tabla</summary>
              <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-border"><table className="w-full"><tbody className="divide-y divide-border">{s.barras.filter((b) => b.n).reverse().map((b) => <tr key={b.clave}><td className="px-3 py-1.5">{b.detalle}</td><td className="px-3 py-1.5 text-right font-semibold tabular-nums">{b.n}</td></tr>)}</tbody></table></div>
            </details>
          </Panel>

          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Panel titulo="Por supervisora" detalle="Registrados y cuántos de ellos ya entraron a la app.">
              <Ranking total={total} filas={supervisoras.map((x) => ({ nombre: x.nombre, n: x.n, nota: `${x.entraron} ya ${x.entraron === 1 ? 'entró' : 'entraron'} (${pct(x.entraron, x.n)}%)` }))} />
            </Panel>
            <Panel titulo="Por formulario" detalle="Qué enlace trae más registros.">
              <Ranking total={total} filas={formularios} />
            </Panel>
          </div>

          <Panel titulo="De dónde vienen" detalle={ubicados.length < total ? `${ubicados.length} de ${total} tienen departamento. El formulario lo pide a los nuevos${administra ? '; el de los anteriores se completa en Lista.' : '.'}` : 'Departamento que cada persona indicó al registrarse.'}>
            {ubicados.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">Aún nadie de este grupo tiene departamento.</p>
            ) : (
              <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
                <MapaRegistros puntos={puntos} />
                <div className="flex flex-col gap-6">
                  <Ranking total={total} filas={[...departamentos, ...(ubicados.length < total ? [{ nombre: 'Sin dato', n: total - ubicados.length, apagada: true }] : [])]} />
                  {municipios.length > 0 && <div><h3 className="mb-2 text-sm font-bold">Municipios con más registros</h3><ol className="text-sm">{municipios.slice(0, 5).map((m) => <li key={m.nombre} className="flex justify-between gap-3 py-0.5"><span className="truncate">{m.nombre}</span><b className="tabular-nums">{m.n}</b></li>)}</ol></div>}
                </div>
              </div>
            )}
          </Panel>

          <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
            <Panel titulo="Día de la semana" detalle="Cuándo conviene publicar el formulario."><Columnas barras={porDiaSemana(filas)} alto={130} etiquetas={7} nombre="Registros por día de la semana" /></Panel>
            <Panel titulo="Hora del registro" detalle="Hora de Guatemala."><Columnas barras={porHora(filas)} alto={130} etiquetas={8} nombre="Registros por hora" /></Panel>
          </div>
        </>
      )}
    </main>
  )
}
