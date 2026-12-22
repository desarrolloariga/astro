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

/** La contraseña temporal se muestra una vez en la página del proyecto; no viaja en la dirección. */
async function mostrarClave(proyectoId: number, correo: string, contrasena: string) {
  ;(await cookies()).set('proyecto_clave', JSON.stringify({ correo, contrasena }), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 120, path: `${R}/${proyectoId}`,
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

/** Crea la cuenta de acceso. app «proyecto»: el alta automática de usuarios de ASTRO la ignora. */
async function crearCuenta(proyectoId: number, f: FormData, ruta: string) {
  const nombre = txt(f, 'usuario_nombre').slice(0, 120)
  const correo = txt(f, 'usuario_correo').toLowerCase()
  if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) volver(ruta, 'error', 'Escribe el nombre y un correo válido para la cuenta')
  const admin = createAdminClient()
  const contrasena = temporal()
  const { data, error } = await admin.auth.admin.createUser({ email: correo, password: contrasena, email_confirm: true, app_metadata: { app: 'proyecto' }, user_metadata: { nombre } })
  if (error || !data.user) {
    volver(ruta, 'error', /already|registered|exists/i.test(error?.message ?? '') ? 'Ese correo ya tiene una cuenta (de ASTRO o de otro proyecto): usa uno distinto' : 'No se pudo crear la cuenta')
  }
  const { error: fallo } = await admin.from('proyecto_usuarios')
    .insert({ proyecto_id: proyectoId, auth_uid: data.user.id, nombre, correo, rol: txt(f, 'usuario_rol') === 'vendedor' ? 'vendedor' : 'administrador' })
  if (fallo) {
    await admin.auth.admin.deleteUser(data.user.id)
    volver(ruta, 'error', fallo.message)
  }
  await mostrarClave(proyectoId, correo, contrasena)
}

export async function crearProyecto(formData: FormData) {
  await exigir()
  const d = datos(formData, R)
  const { data, error } = await (await createClient()).from('proyectos').insert(d).select('id').single()
  if (error) return volver(R, 'error', error.message)
  const ruta = `${R}/${data.id}`
  revalidatePath(R)
  await crearCuenta(data.id, formData, ruta)
  volver(ruta, 'ok', 'Proyecto creado')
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
  await crearCuenta(id, formData, `${R}/${id}`)
  revalidatePath(`${R}/${id}`)
  volver(`${R}/${id}`, 'ok', 'Cuenta creada')
}

export async function cambiarCuenta(formData: FormData) {
  await exigir()
  const id = Number(txt(formData, 'id'))
  const ruta = `${R}/${id}`
  const admin = createAdminClient()
  const { data: u } = await admin.from('proyecto_usuarios').select('id, auth_uid, correo, activo').eq('id', Number(txt(formData, 'usuario'))).eq('proyecto_id', id).maybeSingle()
  if (!u) return volver(ruta, 'error', 'La cuenta no existe')
  if (txt(formData, 'accion') === 'contrasena') {
    const contrasena = temporal()
    const { error } = await admin.auth.admin.updateUserById(u.auth_uid, { password: contrasena })
    if (error) volver(ruta, 'error', 'No se pudo cambiar la contraseña')
    await mostrarClave(id, u.correo, contrasena)
    volver(ruta, 'ok', 'Contraseña cambiada')
  }
  await admin.from('proyecto_usuarios').update({ activo: !u.activo }).eq('id', u.id)
  revalidatePath(ruta)
  volver(ruta, 'ok', u.activo ? 'Cuenta desactivada: ya no puede entrar' : 'Cuenta activada')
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
