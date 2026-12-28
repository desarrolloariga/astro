import { diaGuatemala, type Filtros, type Registrado } from '@/lib/embajadores-registrados'

export type Barra = { clave: string; etiqueta: string; n: number; detalle?: string }
const DIA = 864e5
const sumar = (dia: string, n: number) => new Date(Date.parse(dia + 'T12:00:00Z') + n * DIA).toISOString().slice(0, 10)
const corto = (dia: string) => new Date(dia + 'T12:00:00Z').toLocaleDateString('es-GT', { day: 'numeric', month: 'short', timeZone: 'UTC' })
export const largo = (dia: string) => new Date(dia + 'T12:00:00Z').toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

/** Registros por día, con los días en cero; por semana si el período pasa de 62 días. */
export function serie(filas: Registrado[], f: Filtros): { barras: Barra[]; porSemana: boolean; dias: number } {
  if (!filas.length) return { barras: [], porSemana: false, dias: 0 }
  const cuenta = new Map<string, number>()
  for (const r of filas) { const d = diaGuatemala(r.registro); cuenta.set(d, (cuenta.get(d) ?? 0) + 1) }
  const hoy = diaGuatemala(new Date().toISOString())
  const inicio = f.desde || [...cuenta.keys()].sort()[0]
  const fin = f.hasta && f.hasta < hoy ? f.hasta : hoy
  const dias: { d: string; n: number }[] = []
  for (let d = inicio; d <= fin; d = sumar(d, 1)) dias.push({ d, n: cuenta.get(d) ?? 0 })
  if (dias.length <= 62) return { barras: dias.map(({ d, n }) => ({ clave: d, etiqueta: corto(d), n, detalle: largo(d) })), porSemana: false, dias: dias.length }
  const semanas: Barra[] = []
  for (let i = 0; i < dias.length; i += 7) {
    const s = dias.slice(i, i + 7)
    semanas.push({ clave: s[0].d, etiqueta: corto(s[0].d), n: s.reduce((a, x) => a + x.n, 0), detalle: `${corto(s[0].d)} al ${corto(s.at(-1)!.d)}` })
  }
  return { barras: semanas, porSemana: true, dias: dias.length }
}

/** Agrupa y ordena de mayor a menor. */
export function agrupar(filas: Registrado[], clave: (r: Registrado) => string) {
  const m = new Map<string, Registrado[]>()
  for (const r of filas) m.set(clave(r), [...(m.get(clave(r)) ?? []), r])
  return [...m].map(([nombre, rs]) => ({ nombre, n: rs.length, entraron: rs.filter((r) => r.ultimoIngreso).length })).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'))
}

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
export function porDiaSemana(filas: Registrado[]): Barra[] {
  const c = Array(7).fill(0)
  for (const r of filas) c[(new Date(diaGuatemala(r.registro) + 'T12:00:00Z').getUTCDay() + 6) % 7]++
  return DIAS.map((d, i) => ({ clave: d, etiqueta: d.slice(0, 3), n: c[i], detalle: d }))
}
export function porHora(filas: Registrado[]): Barra[] {
  const c = Array(24).fill(0)
  for (const r of filas) c[Number(new Date(r.registro).toLocaleString('en-US', { timeZone: 'America/Guatemala', hour: '2-digit', hourCycle: 'h23' }))]++
  return c.map((n, h) => ({ clave: String(h), etiqueta: `${h}h`, n, detalle: `${h}:00 a ${h}:59` }))
}
