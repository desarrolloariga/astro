export const boton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50'
export const botonSuave = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-sm font-semibold text-card-foreground transition-colors hover:bg-secondary disabled:opacity-50'
export const campo = 'w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-card-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/25 md:text-sm'
export const tarjeta = 'rounded-xl border border-border bg-card text-card-foreground'
export const etiqueta = 'flex flex-col gap-1.5 text-sm font-medium'

export function Aviso({ ok, error }: { ok?: string; error?: string }) {
  if (error) return <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-900">{error}</p>
  if (ok) return <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{ok}</p>
  return null
}

export function Titulo({ titulo, detalle, children }: { titulo: string; detalle?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
        {detalle && <p className="mt-1 max-w-2xl text-sm opacity-75">{detalle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export const Vacio = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-xl border border-dashed border-border px-4 py-12 text-center text-sm opacity-80">{children}</div>
)

export const fechaCorta = (f: string) => new Date(f).toLocaleDateString('es-GT', { timeZone: 'America/Guatemala', day: '2-digit', month: 'short', year: 'numeric' })
