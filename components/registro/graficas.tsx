import { cn } from '@/lib/utils'
import type { Barra } from '@/lib/analitica-registros'

export function Panel({ titulo, detalle, children, className }: { titulo: string; detalle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5', className)}>
      <div><h2 className="font-bold">{titulo}</h2>{detalle && <p className="text-sm text-muted-foreground">{detalle}</p>}</div>
      {children}
    </section>
  )
}

/** Columnas de una sola serie: valor directo en el máximo, y en cada una al pasar el cursor o con el teclado. */
export function Columnas({ barras, alto = 180, etiquetas = 8, nombre }: { barras: Barra[]; alto?: number; etiquetas?: number; nombre: string }) {
  const max = Math.max(1, ...barras.map((b) => b.n))
  const pico = barras.findIndex((b) => b.n === max)
  const paso = Math.max(1, Math.ceil(barras.length / etiquetas))
  return (
    <div>
      <ul className="flex items-end gap-[2px] border-b border-border" style={{ height: alto + 22 }} aria-label={nombre}>
        {barras.map((b, i) => (
          <li key={b.clave} tabIndex={0} aria-label={`${b.detalle ?? b.etiqueta}: ${b.n}`} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end outline-none">
            {i === pico && b.n > 0 && <span className="text-xs font-bold tabular-nums group-hover:invisible group-focus:invisible">{b.n}</span>}
            <span className="w-full max-w-9 rounded-t-[4px] bg-primary group-hover:bg-foreground group-focus:bg-foreground" style={{ height: b.n ? Math.max(3, (b.n / max) * alto) : 0 }} />
            <span className={cn('pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-lg bg-foreground px-2.5 py-1.5 text-xs text-background shadow-lg group-hover:block group-focus:block',
              i < barras.length * 0.25 ? 'left-0' : i > barras.length * 0.75 ? 'right-0' : 'left-1/2 -translate-x-1/2')}>
              <b className="tabular-nums">{b.n}</b> · {b.detalle ?? b.etiqueta}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex gap-[2px] text-[11px] text-muted-foreground" aria-hidden="true">
        {barras.map((b, i) => <span key={b.clave} className="relative h-4 min-w-0 flex-1">{i % paso === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{b.etiqueta}</span>}</span>)}
      </div>
    </div>
  )
}

/** Ranking en barras horizontales: el nombre y el valor siempre a la vista. */
export function Ranking({ filas, total }: { filas: { nombre: string; n: number; nota?: string; apagada?: boolean }[]; total: number }) {
  const max = Math.max(1, ...filas.map((f) => f.n))
  return (
    <ul className="flex flex-col gap-3">
      {filas.map((f) => (
        <li key={f.nombre}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">{f.nombre}</span>
            <span className="shrink-0 tabular-nums"><b>{f.n}</b> <span className="text-muted-foreground">· {Math.round((f.n / Math.max(1, total)) * 100)}%</span></span>
          </div>
          <div className="mt-1 h-2.5 rounded-r-[4px] bg-muted"><div className={cn('h-full rounded-r-[4px]', f.apagada ? 'bg-muted-foreground/50' : 'bg-primary')} style={{ width: `${(f.n / max) * 100}%` }} /></div>
          {f.nota && <p className="mt-1 text-xs text-muted-foreground">{f.nota}</p>}
        </li>
      ))}
    </ul>
  )
}
