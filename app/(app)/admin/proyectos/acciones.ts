'use server'

import { randomInt } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { tienePermiso } from '@/lib/permisos'

const R = '/admin/proyectos'
const txt = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
function volver(ruta: string, clave: 'ok' | 'error', mensaje: string): never {
  redirect(`${ruta}?${clave}=${encodeURIComponent(mensaje)}`)
}
async function exigir() {
  if (!(await tienePermiso('proyectos', 'gestionar'))) redirect('/inicio')
}
const temporal = () => `Proyecto-${randomInt(100000, 999999)}`

/** La contraseña temporal se muestra una vez en las páginas de Proyectos; no viaja en la dirección. */
async function mostrarClave(correo: string, contrasena: string) {
  ;(await cookies()).set('proyecto_clave', JSON.stringify({ correo, contrasena }), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 120, path: R,
  })
}

function datos(f: FormData, ruta: string) {
  const nombre = txt(f, 'nombre').slice(0, 120)
  const descuento = Number(txt(f, 'descuento') || 0)
  if (!nombre) volver(ruta, 'error', 'Escribe el nombre del proyecto')
  if (!(descuento >= 0 && descuento < 100)) volver(ruta, 'error', 'El descuento va de 0 a 99.99 %')
  const responsable_id = Number(txt(f, 'responsable_id'))
  if (!responsable_id) volver(ruta, 'error', 'Elige quién atiende al proyecto')
  return { nombre, descuento_pct: descuento, responsable_id }
}

type Cuenta = { nombre: string; correo: string; rol: 'administrador' | 'vendedor' }

function datosCuenta(f: FormData, ruta: string): Cuenta {
  const nombre = txt(f, 'usuario_nombre').slice(0, 120)
  const correo = txt(f, 'usuario_correo').toLowerCase()
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) volver(ruta, 'error', 'Escribe el nombre y un correo válido para la cuenta')
  return { nombre, correo, rol: txt(f, 'usuario_rol') === 'vendedor' ? 'vendedor' : 'administrador' }
}

const avisoAcceso = (correo: string, nueva: boolean) =>
  nueva ? 'Cuenta creada' : `${correo} ya tenía cuenta: entra con su contraseña de siempre y elige el proyecto`

/**
 * Da acceso a uno o varios proyectos. Si el correo ya tiene cuenta (de otro
 * proyecto o de ASTRO) usa esa misma, sin tocar su contraseña; si no, la crea.
 * app «proyecto»: el alta automática de usuarios de ASTRO la ignora.
 * Devuelve si la cuenta es nueva.
 */
async function darAcceso(proyectos: number[], { nombre, correo, rol }: Cuenta, ruta: string): Promise<boolean> {
  const admin = createAdminClient()
  const [{ data: previa }, { data: deAstro }] = await Promise.all([
    admin.from('proyecto_usuarios').select('auth_uid').eq('correo', correo).limit(1).maybeSingle(),
    admin.from('usuarios').select('auth_uid').eq('correo', correo).eq('activo', true).not('auth_uid', 'is', null).limit(1).maybeSingle(),
  ])
  let uid = (previa?.auth_uid ?? deAstro?.auth_uid) as string | undefined
  const nueva = !uid
  const contrasena = temporal()
  if (!uid) {
    const { data, error } = await admin.auth.admin.createUser({ email: correo, password: contrasena, email_confirm: true, app_metadata: { app: 'proyecto' }, user_metadata: { nombre } })
    if (error || !data.user) {
      return volver(ruta, 'error', /already|registered|exists/i.test(error?.message ?? '') ? 'Ese correo pertenece a una cuenta desactivada: actívala en Usuarios o usa otro' : 'No se pudo crear la cuenta')
    }
    uid = data.user.id
  }
  // Donde ya tenía acceso, lo deja activo y con el tipo elegido.
  const { error } = await admin.from('proyecto_usuarios')
    .upsert(proyectos.map((proyecto_id) => ({ proyecto_id, auth_uid: uid, nombre, correo, rol, activo: true })), { onConflict: 'proyecto_id,auth_uid' })
  if (error) {
    if (nueva) await admin.auth.admin.deleteUser(uid)
    volver(ruta, 'error', /ON CONFLICT|_auth_uid_key|_usuarios_correo_key/i.test(error.message) ? 'Falta correr la migración 048 en Supabase' : error.message)
  }
  if (nueva) await mostrarClave(correo, contrasena)
  return nueva
}

export async function crearProyecto(formData: FormData) {
  await exigir()
  const d = datos(formData, R)
  const cuenta = datosCuenta(formData, R)
  const { data, error } = await (await createClient()).from('proyectos').insert(d).select('id').single()
  if (error) return volver(R, 'error', error.message)
  const ruta = `${R}/${data.id}`
  revalidatePath(R)
  const nueva = await darAcceso([data.id], cuenta, ruta)
  volver(ruta, 'ok', `Proyecto creado. ${avisoAcceso(cuenta.correo, nueva)}`)
}

export async function actualizarProyecto(formData: FormData) {
  await exigir()
  const id = Number(txt(formData, 'id'))
  const ruta = `${R}/${id}`
  const { error } = await (await createClient()).from('proyectos')
    .update({ ...datos(formData, ruta), activo: formData.get('activo') === 'on', fecha_actualizacion: new Date().toISOString() }).eq('id', id)
  if (error) volver(ruta, 'error', error.message)
  revalidatePath(ruta)
  volver(ruta, 'ok', 'Proyecto actualizado')
}

export async function agregarCuenta(formData: FormData) {
  await exigir()
  const id = Number(txt(formData, 'id'))
  const ruta = `${R}/${id}`
  const cuenta = datosCuenta(formData, ruta)
  const nueva = await darAcceso([id], cuenta, ruta)
  revalidatePath(ruta)
  volver(ruta, 'ok', avisoAcceso(cuenta.correo, nueva))
}

/** Un solo correo para varios proyectos. */
export async function darAccesoVarios(formData: FormData) {
  await exigir()
  const proyectos = [...new Set(formData.getAll('proyectos').map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  if (!proyectos.length) volver(R, 'error', 'Marca al menos un proyecto')
  const cuenta = datosCuenta(formData, R)
  const nueva = await darAcceso(proyectos, cuenta, R)
  revalidatePath(R, 'layout')
  volver(R, 'ok', avisoAcceso(cuenta.correo, nueva))
}

export async function cambiarCuenta(formData: FormData) {
  await exigir()
  const id = Number(txt(formData, 'id'))
  const ruta = `${R}/${id}`
  const admin = createAdminClient()
  const { data: u } = await admin.from('proyecto_usuarios').select('id, auth_uid, correo, activo').eq('id', Number(txt(formData, 'usuario'))).eq('proyecto_id', id).maybeSingle()
  if (!u) return volver(ruta, 'error', 'La cuenta no existe')
  if (txt(formData, 'accion') === 'contrasena') {
    // Una cuenta de ASTRO usa la misma contraseña en todo el sistema: no se cambia desde aquí.
    const { data: deAstro } = await admin.from('usuarios').select('id').eq('auth_uid', u.auth_uid).maybeSingle()
    if (deAstro) volver(ruta, 'error', 'Esta persona entra con su cuenta de ASTRO: puede cambiar su contraseña con «¿Olvidaste tu contraseña?»')
    const contrasena = temporal()
    const { error } = await admin.auth.admin.updateUserById(u.auth_uid, { password: contrasena })
    if (error) volver(ruta, 'error', 'No se pudo cambiar la contraseña')
    await mostrarClave(u.correo, contrasena)
    volver(ruta, 'ok', 'Contraseña cambiada')
  }
  await admin.from('proyecto_usuarios').update({ activo: !u.activo }).eq('id', u.id)
  revalidatePath(ruta)
  volver(ruta, 'ok', u.activo ? 'Cuenta desactivada: ya no puede entrar a este proyecto' : 'Cuenta activada')
}

export async function liquidarProyecto(formData: FormData) {
  await exigir()
  const id = Number(txt(formData, 'id'))
  const ruta = `${R}/${id}`
  const { data, error } = await (await createClient()).rpc('fn_proyecto_liquidar', {
    p_proyecto_id: id, p_ventas: formData.getAll('ventas').map(Number), p_metodo: txt(formData, 'metodo'), p_referencia: txt(formData, 'referencia'),
  })
  if (error) volver(ruta, 'error', error.message)
  revalidatePath(ruta)
  volver(ruta, 'ok', `Pago registrado por Q ${Number(data).toLocaleString('en-US', { minimumFractionDigits: 2 })}`)
}
