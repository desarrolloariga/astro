'use server'

import { randomBytes } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { tienePermiso } from '@/lib/permisos'
import { obtenerUsuarioActual } from '@/lib/usuario'

const RUTA = '/admin/usuarios/registro'
const txt = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

function volver(clave: 'ok' | 'error', mensaje: string): never {
  redirect(`${RUTA}?${clave}=${encodeURIComponent(mensaje)}`)
}

/** Frases de expectativa: una por línea, sin vacías, máximo 8. */
function leerMensajes(f: FormData) {
  return txt(f, 'mensajes_expectativa')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 8)
}

function datosBienvenida(f: FormData) {
  return {
    titulo_bienvenida: txt(f, 'titulo_bienvenida') || '¡Felicidades por inscribirte!',
    mensaje_bienvenida: txt(f, 'mensaje_bienvenida') || null,
    mensajes_expectativa: leerMensajes(f),
    fecha_lanzamiento: txt(f, 'fecha_lanzamiento') || null,
    permitir_ingreso: f.get('permitir_ingreso') === 'on',
  }
}

/** Rol con que quedan los registrados y supervisoras que ofrece la primera vista del formulario. */
function datosAcceso(f: FormData) {
  const rol = txt(f, 'rol_inicial')
  const ids = f
    .getAll('supervisores_ids')
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0)
  return { rol_inicial: rol === 'embajador' ? 'embajador' : 'preregistro', supervisores_ids: [...new Set(ids)] }
}

export async function crearEnlaceRegistro(formData: FormData) {
  const [esAdmin, puedeEmbajador, yo] = await Promise.all([
    tienePermiso('usuarios', 'crear'),
    tienePermiso('usuarios', 'crear_embajador'),
    obtenerUsuarioActual(),
  ])
  if (!esAdmin && !puedeEmbajador) redirect('/inicio')
  const nombre = txt(formData, 'nombre')
  if (!nombre) volver('error', 'Ponle un nombre al enlace (ej. Campaña de lanzamiento)')
  // Un asesor solo crea enlaces con él como superior; administración elige.
  const superiorId = esAdmin ? Number(txt(formData, 'superior_id')) || yo.id : yo.id
  const cupo = Number(txt(formData, 'cupo')) || null
  const vence = txt(formData, 'vence')
  const supabase = await createClient()
  const { error } = await supabase.from('enlaces_registro').insert({
    token: randomBytes(16).toString('hex'),
    nombre,
    superior_id: superiorId,
    tipo_embajador: txt(formData, 'tipo_embajador') || 'A1',
    cupo: cupo && cupo > 0 ? Math.floor(cupo) : null,
    vence: vence ? `${vence}T23:59:59-06:00` : null,
    creado_por: yo.id,
    ...datosBienvenida(formData),
    ...datosAcceso(formData),
  })
  if (error) volver('error', error.message)
  revalidatePath(RUTA)
  volver('ok', 'Enlace creado: cópialo y compártelo con los futuros embajadores')
}

export async function actualizarEnlaceRegistro(formData: FormData) {
  const id = Number(txt(formData, 'id'))
  const supabase = await createClient()
  const { data, error } = await supabase.from('enlaces_registro').update({ ...datosBienvenida(formData), fecha_actualizacion: new Date().toISOString() }).eq('id', id).select('id')
  if (error) volver('error', error.message)
  if (!data?.length) volver('error', 'No tienes permiso para editar ese enlace')
  revalidatePath(RUTA)
  volver('ok', 'Mensajes actualizados')
}

export async function alternarEnlaceRegistro(formData: FormData) {
  const id = Number(txt(formData, 'id'))
  const activo = txt(formData, 'activo') === 'si'
  const supabase = await createClient()
  const { data, error } = await supabase.from('enlaces_registro').update({ activo, fecha_actualizacion: new Date().toISOString() }).eq('id', id).select('id')
  if (error) volver('error', error.message)
  if (!data?.length) volver('error', 'No tienes permiso para cambiar ese enlace')
  revalidatePath(RUTA)
  volver('ok', activo ? 'Enlace activado' : 'Enlace desactivado: ya no acepta registros')
}

export async function actualizarAccesoEnlace(formData: FormData) {
  const id = Number(txt(formData, 'id'))
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enlaces_registro')
    .update({ ...datosAcceso(formData), fecha_actualizacion: new Date().toISOString() })
    .eq('id', id)
    .select('id')
  if (error) volver('error', error.message)
  if (!data?.length) volver('error', 'No tienes permiso para editar ese enlace')
  revalidatePath(RUTA)
  volver('ok', 'Supervisoras y acceso del enlace actualizados')
}

/** Día del lanzamiento: todos los embajadores preregistrados pasan a embajador con acceso completo. */
export async function activarPreregistrados() {
  if (!(await tienePermiso('usuarios', 'crear'))) volver('error', 'Solo administración puede activar a los embajadores')
  const admin = createAdminClient()
  const { data: roles } = await admin.from('roles').select('id, nombre').in('nombre', ['preregistro', 'embajador'])
  const idDe = (n: string) => roles?.find((r) => r.nombre === n)?.id
  const pre = idDe('preregistro')
  const emb = idDe('embajador')
  if (!pre || !emb) volver('error', 'Falta correr la migración 044')
  const { data, error } = await admin.from('usuarios').update({ rol_id: emb }).eq('rol_id', pre).select('id')
  if (error) volver('error', error.message)
  revalidatePath(RUTA)
  volver('ok', `${data?.length ?? 0} embajador(es) ya tienen acceso completo`)
}
