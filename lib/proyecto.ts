import type { CSSProperties } from 'react'

/** Proyectos: sucursales externas que ARIGA surte de joyería. Tipos y marca, compartidos entre servidor y navegador. */

export type ColoresInterfaz = { principal: string; menu: string; fondo: string; tarjetas: string; texto: string; bordes: string }
export type ColoresCatalogo = { principal: string; encabezado: string; fondo: string; tarjetas: string; texto: string; precio: string }
export type PosicionMarca = 'centro' | 'arriba_izquierda' | 'arriba_derecha' | 'abajo_izquierda' | 'abajo_derecha' | 'mosaico'
export type MarcaAgua = { activa: boolean; posicion: PosicionMarca; opacidad: number; tamano: number }
export type EntregaCliente = 'envio' | 'retiro'

export type Logo = { id: number; nombre: string; url: string }

export type Proyecto = {
  id: number
  nombre: string
  activo: boolean
  responsable_id: number
  descuento_pct: number
  margen_pct: number
  colores: ColoresInterfaz
  colores_catalogo: ColoresCatalogo
  marca_agua: MarcaAgua
  logo_id: number | null
  logo_catalogo_id: number | null
  logo_marca_agua_id: number | null
  portada_url: string | null
  slogan: string | null
  anuncio: string | null
  telefono: string | null
  whatsapp: string | null
  direccion: string | null
  redes: string | null
  entrega: EntregaCliente[]
  logos: Logo[]
}

export type Pieza = {
  id: number
  codigo: string
  nombre: string
  descripcion: string | null
  categoria_id: number
  categoria: string
  material: string | null
  kilataje: string | null
  piedras: string | null
  peso_gramos: number | null
  fotos: string[]
  existencia: number
  precio_ariga: number
  precio: number
  precio_propio: number | null
  oculta: boolean
}

export type LineaVenta = { id: number; codigo: string; nombre: string; cantidad: number; precio: number; precio_ariga?: number }

export const COLORES_INTERFAZ: ColoresInterfaz = {
  principal: '#1F2937', menu: '#111827', fondo: '#F7F7F5', tarjetas: '#FFFFFF', texto: '#111111', bordes: '#E5E5E0',
}
export const COLORES_CATALOGO: ColoresCatalogo = {
  principal: '#1F2937', encabezado: '#FFFFFF', fondo: '#F7F7F5', tarjetas: '#FFFFFF', texto: '#111111', precio: '#111111',
}
export const MARCA_AGUA: MarcaAgua = { activa: true, posicion: 'abajo_derecha', opacidad: 55, tamano: 28 }

export const CAMPOS_INTERFAZ: { clave: keyof ColoresInterfaz; etiqueta: string }[] = [
  { clave: 'principal', etiqueta: 'Botones y acentos' },
  { clave: 'menu', etiqueta: 'Menú' },
  { clave: 'fondo', etiqueta: 'Fondo' },
  { clave: 'tarjetas', etiqueta: 'Tarjetas' },
  { clave: 'texto', etiqueta: 'Texto' },
  { clave: 'bordes', etiqueta: 'Bordes' },
]
export const CAMPOS_CATALOGO: { clave: keyof ColoresCatalogo; etiqueta: string }[] = [
  { clave: 'principal', etiqueta: 'Botones' },
  { clave: 'encabezado', etiqueta: 'Encabezado' },
  { clave: 'fondo', etiqueta: 'Fondo' },
  { clave: 'tarjetas', etiqueta: 'Tarjetas' },
  { clave: 'texto', etiqueta: 'Texto' },
  { clave: 'precio', etiqueta: 'Precio' },
]
export const POSICIONES: { valor: PosicionMarca; etiqueta: string }[] = [
  { valor: 'abajo_derecha', etiqueta: 'Abajo a la derecha' },
  { valor: 'abajo_izquierda', etiqueta: 'Abajo a la izquierda' },
  { valor: 'arriba_derecha', etiqueta: 'Arriba a la derecha' },
  { valor: 'arriba_izquierda', etiqueta: 'Arriba a la izquierda' },
  { valor: 'centro', etiqueta: 'Centro' },
  { valor: 'mosaico', etiqueta: 'Repetida en toda la foto' },
]

const HEX = /^#[0-9a-f]{6}$/i
export const esHex = (v: unknown): v is string => typeof v === 'string' && HEX.test(v)

export function leerColores<T extends Record<string, string>>(valor: unknown, defecto: T): T {
  const o = valor && typeof valor === 'object' ? (valor as Record<string, unknown>) : {}
  return Object.fromEntries(Object.entries(defecto).map(([k, d]) => [k, esHex(o[k]) ? o[k] : d])) as T
}

const acotar = (v: unknown, min: number, max: number, def: number) => {
  const n = Number(v)
  return v != null && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : def
}

export function leerMarcaAgua(valor: unknown): MarcaAgua {
  const o = valor && typeof valor === 'object' ? (valor as Record<string, unknown>) : {}
  return {
    activa: o.activa !== false,
    posicion: POSICIONES.some((p) => p.valor === o.posicion) ? (o.posicion as PosicionMarca) : MARCA_AGUA.posicion,
    opacidad: acotar(o.opacidad, 10, 100, MARCA_AGUA.opacidad),
    tamano: acotar(o.tamano, 10, 90, MARCA_AGUA.tamano),
  }
}

/* ---------- Contraste: el proyecto elige los colores; el texto encima siempre se lee ---------- */
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const aHex = (c: number[]) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')
const luz = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contraste = (a: string, b: string) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
export const mezclar = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)]
  return aHex(x.map((v, i) => v + (y[i] - v) * t))
}
/** Negro o blanco, el que mejor se lea sobre `fondo`. */
export const textoSobre = (fondo: string) => (contraste(fondo, '#FFFFFF') >= contraste(fondo, '#000000') ? '#FFFFFF' : '#000000')
/** `color` ajustado hacia negro o blanco hasta leerse (4.5:1) sobre `fondo`. */
export function legible(color: string, fondo: string) {
  const hacia = textoSobre(fondo)
  for (let t = 0; t <= 1; t += 0.1) {
    const c = mezclar(color, hacia, t)
    if (contraste(c, fondo) >= 4.5) return c
  }
  return hacia
}

/** Variables del tema (app/globals.css) con los colores del proyecto. */
export function temaInterfaz(c: ColoresInterfaz): CSSProperties {
  const texto = legible(c.texto, c.tarjetas)
  const menuTexto = textoSobre(c.menu)
  const suave = mezclar(c.fondo, c.texto, 0.06)
  return {
    '--background': c.fondo, '--foreground': legible(c.texto, c.fondo),
    '--card': c.tarjetas, '--card-foreground': texto, '--popover': c.tarjetas, '--popover-foreground': texto,
    '--primary': c.principal, '--primary-foreground': textoSobre(c.principal), '--primary-texto': legible(c.principal, c.tarjetas),
    '--secondary': suave, '--secondary-foreground': legible(c.texto, suave),
    '--muted': suave, '--muted-foreground': legible(mezclar(c.texto, c.tarjetas, 0.4), c.tarjetas),
    '--accent': mezclar(c.tarjetas, c.principal, 0.1), '--accent-foreground': texto,
    '--border': c.bordes, '--input': c.bordes, '--ring': c.principal,
    '--sidebar': c.menu, '--sidebar-foreground': menuTexto,
    '--sidebar-accent': mezclar(c.menu, menuTexto, 0.14), '--sidebar-accent-foreground': menuTexto,
    '--sidebar-border': mezclar(c.menu, menuTexto, 0.16),
    '--sidebar-primary': c.principal, '--sidebar-primary-foreground': textoSobre(c.principal),
  } as CSSProperties
}

/** Variables del catálogo público. */
export function temaCatalogo(c: ColoresCatalogo): CSSProperties {
  const texto = legible(c.texto, c.tarjetas)
  return {
    '--p': c.principal, '--p-t': textoSobre(c.principal),
    '--enc': c.encabezado, '--enc-t': textoSobre(c.encabezado), '--enc-b': mezclar(c.encabezado, textoSobre(c.encabezado), 0.12),
    '--fon': c.fondo, '--fon-t': legible(c.texto, c.fondo),
    '--tar': c.tarjetas, '--tar-t': texto, '--sua': legible(mezclar(texto, c.tarjetas, 0.4), c.tarjetas), '--bor': mezclar(c.tarjetas, texto, 0.12),
    '--pre': legible(c.precio, c.tarjetas),
  } as CSSProperties
}

export const quetzales = (n: number) => `Q ${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Texto corto que cambia cuando cambia la marca de agua: permite guardar la foto en caché para siempre. */
export function versionMarca(p: Pick<Proyecto, 'marca_agua' | 'logo_marca_agua_id'>) {
  const m = p.marca_agua
  return m.activa && p.logo_marca_agua_id ? `${p.logo_marca_agua_id}-${m.posicion[0]}${m.posicion.slice(-3)}-${m.opacidad}-${m.tamano}` : 'x'
}

/** Foto de una pieza con la marca de agua del proyecto (app/p/foto). */
export function fotoProyecto(
  p: Pick<Proyecto, 'id' | 'marca_agua' | 'logo_marca_agua_id'>, pieza: Pick<Pieza, 'id' | 'fotos'>, n = 0, opciones: { grande?: boolean; descargar?: boolean } = {},
) {
  if (!pieza.fotos[n]) return null
  const huella = pieza.fotos[n].split('/').pop()?.replace(/\W/g, '').slice(-14) ?? ''
  return `/p/foto/${p.id}/${pieza.id}/${n}.jpg?v=${versionMarca(p)}-${huella}${opciones.grande || opciones.descargar ? '&g=1' : ''}${opciones.descargar ? '&d=1' : ''}`
}

export const enlaceWhatsapp = (telefono: string | null, texto: string) => {
  const n = (telefono ?? '').replace(/\D/g, '')
  return `https://wa.me/${n.length === 8 ? '502' + n : n}?text=${encodeURIComponent(texto)}`
}

/** Proyecto elegido por quien tiene acceso a varios. El servidor siempre comprueba que sea suyo. */
export const COOKIE_PROYECTO = 'astro_proyecto'

/** Opciones de un desplegable de proyectos; los nombres repetidos llevan su número para distinguirlos. */
export function opcionesProyecto(proyectos: { id: number; nombre: string }[]) {
  return proyectos
    .map(({ id, nombre }) => ({ id, nombre: proyectos.some((o) => o.id !== id && o.nombre === nombre) ? `${nombre} (n.º ${id})` : nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}
