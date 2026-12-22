import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  COLORES_CATALOGO, COLORES_INTERFAZ, leerColores, leerMarcaAgua, type EntregaCliente, type Logo, type Pieza, type Proyecto,
} from '@/lib/proyecto'

/**
 * Portal de Proyectos. Las cuentas de proyecto no leen la base directo (no son
 * usuarios de ASTRO): el servidor consulta con la llave de servicio y SIEMPRE
 * filtra por el proyecto de la sesión, que sale de aquí y nunca del navegador.
 */
export type SesionProyecto = {
  usuario: { id: number; nombre: string; correo: string; rol: 'administrador' | 'vendedor' }
  proyecto: Proyecto
}

type Fila = Record<string, unknown>

export function leerProyecto(f: Fila): Proyecto {
  return {
    ...(f as unknown as Proyecto),
    descuento_pct: Number(f.descuento_pct),
    margen_pct: Number(f.margen_pct),
    colores: leerColores(f.colores, COLORES_INTERFAZ),
    colores_catalogo: leerColores(f.colores_catalogo, COLORES_CATALOGO),
    marca_agua: leerMarcaAgua(f.marca_agua),
    entrega: (f.entrega as EntregaCliente[]) ?? ['envio', 'retiro'],
    logos: ((f.logos as Logo[]) ?? []).sort((a, b) => a.id - b.id),
  }
}
export const COLUMNAS_PROYECTO = '*, logos:proyecto_logos!proyecto_logos_proyecto_id_fkey ( id, nombre, url )'

/** Sesión de proyecto, o null si quien navega no es una cuenta de proyecto activa. */
export const obtenerSesionProyecto = cache(async (): Promise<SesionProyecto | null> => {
  const { data } = await (await createClient()).auth.getClaims()
  const uid = data?.claims?.sub
  if (!uid) return null
  const { data: u } = await createAdminClient()
    .from('proyecto_usuarios')
    .select(`id, nombre, correo, rol, proyecto:proyectos!inner ( ${COLUMNAS_PROYECTO} )`)
    .eq('auth_uid', uid).eq('activo', true).eq('proyecto.activo', true)
    .maybeSingle()
  if (!u) return null
  const { proyecto, ...usuario } = u as unknown as SesionProyecto['usuario'] & { proyecto: Fila }
  return { usuario, proyecto: leerProyecto(proyecto) }
})

export async function exigirProyecto() {
  const s = await obtenerSesionProyecto()
  if (!s) redirect('/proyecto/login')
  return s
}

/** Marca y precios: solo el administrador del proyecto. */
export async function exigirAdminProyecto() {
  const s = await exigirProyecto()
  if (s.usuario.rol !== 'administrador') redirect('/proyecto?error=' + encodeURIComponent('Solo el administrador del proyecto puede hacer ese cambio'))
  return s
}

export async function cargarPiezas(proyectoId: number, opciones: { catalogoId?: number; ids?: number[] } = {}): Promise<Pieza[]> {
  // La API entrega máximo 1000 filas por llamada: se piden por tandas.
  const admin = createAdminClient()
  const filas: Pieza[] = []
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await admin
      .rpc('fn_proyecto_piezas', { p_proyecto_id: proyectoId, p_catalogo_id: opciones.catalogoId ?? null, p_ids: opciones.ids ?? null })
      .range(desde, desde + 999)
    if (error) throw new Error(error.message)
    filas.push(...((data ?? []) as Pieza[]))
    if ((data ?? []).length < 1000) break
  }
  return filas.map((p) => ({
    ...p, precio: Number(p.precio), precio_ariga: Number(p.precio_ariga),
    precio_propio: p.precio_propio == null ? null : Number(p.precio_propio),
    peso_gramos: p.peso_gramos == null ? null : Number(p.peso_gramos),
  }))
}

export type Catalogo = {
  id: number; proyecto_id: number; token: string; nombre: string; tipo: 'completo' | 'categorias' | 'seleccion' | 'pieza'
  categorias_ids: number[]; productos_ids: number[]; activo: boolean; vence: string | null; visitas: number; fecha_creacion: string
}

/** Catálogo público por su token, con su proyecto. null si no existe, venció o se desactivó. */
export const catalogoPorToken = cache(async (token: string): Promise<{ catalogo: Catalogo; proyecto: Proyecto } | null> => {
  if (!/^[a-f0-9]{32}$/.test(token)) return null
  const { data } = await createAdminClient()
    .from('proyecto_catalogos').select(`*, proyecto:proyectos!inner ( ${COLUMNAS_PROYECTO} )`)
    .eq('token', token).eq('activo', true).eq('proyecto.activo', true).maybeSingle()
  if (!data) return null
  const { proyecto, ...catalogo } = data as unknown as Catalogo & { proyecto: Fila }
  if (catalogo.vence && new Date(catalogo.vence) <= new Date()) return null
  return { catalogo, proyecto: leerProyecto(proyecto) }
})
