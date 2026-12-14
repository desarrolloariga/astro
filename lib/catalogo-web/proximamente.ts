/**
 * «Próximamente»: aviso temporal que cubre el catálogo (con el catálogo
 * difuminado detrás) para generar expectativa antes del lanzamiento.
 * Se guarda en catalogo_config con la clave 'proximamente' y se enciende o
 * apaga desde Configuración del catálogo, sin publicar la app.
 */
export type ConfigProximamente = {
  activo: boolean
  etiqueta: string
  titulo: string
  mensaje: string
  /** YYYY-MM-DD: si es futura, se muestra la cuenta regresiva. */
  fecha_lanzamiento: string | null
}

export const PROXIMAMENTE_DEFECTO: ConfigProximamente = {
  activo: false,
  etiqueta: 'Muy pronto',
  titulo: 'Próximamente accederás al Universo Comercial ASTRO',
  mensaje: 'Estamos preparando marcas, lanzamientos y ofertas exclusivas para ti. Muy pronto se abren las puertas.',
  fecha_lanzamiento: null,
}

const texto = (v: unknown, def: string) => (typeof v === 'string' && v.trim() ? v.trim() : def)

export function leerProximamente(valor: unknown): ConfigProximamente {
  const o = valor && typeof valor === 'object' ? (valor as Record<string, unknown>) : {}
  const fecha = typeof o.fecha_lanzamiento === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.fecha_lanzamiento) ? o.fecha_lanzamiento : null
  return {
    activo: o.activo === true,
    etiqueta: texto(o.etiqueta, PROXIMAMENTE_DEFECTO.etiqueta),
    titulo: texto(o.titulo, PROXIMAMENTE_DEFECTO.titulo),
    mensaje: texto(o.mensaje, PROXIMAMENTE_DEFECTO.mensaje),
    fecha_lanzamiento: fecha,
  }
}

/** true si la fecha de lanzamiento es posterior a hoy en Guatemala. */
export function lanzamientoFuturo(fecha: string | null) {
  if (!fecha) return false
  return fecha > new Date().toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' })
}
