'use server'

import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { accesosProyecto, cargarPiezas, exigirAdminProyecto, exigirProyecto } from '@/lib/proyecto-servidor'
import { CAMPOS_CATALOGO, CAMPOS_INTERFAZ, COOKIE_PROYECTO, esHex, leerMarcaAgua } from '@/lib/proyecto'
import { obtenerUrlBase } from '@/lib/url-publica'

const txt = (f: FormData, k: string) => String(f.get(k) ?? '').trim()
const opc = (f: FormData, k: string, max = 200) => txt(f, k).slice(0, max) || null
const ids = (f: FormData, k: string) => [...new Set(f.getAll(k).flatMap((v) => String(v).split(',')).map(Number).filter((n) => Number.isInteger(n) && n > 0))]
function volver(ruta: string, clave: 'ok' | 'error', mensaje: string): never {
  redirect(`${ruta}${ruta.includes('?') ? '&' : '?'}${clave}=${encodeURIComponent(mensaje)}`)
}
const refrescar = () => revalidatePath('/proyecto', 'layout')

/* ---------- Sesión ---------- */
const olvidarProyecto = async () => (await cookies()).delete({ name: COOKIE_PROYECTO, path: '/proyecto' })

export async function iniciarSesionProyecto(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email: txt(formData, 'correo'), password: String(formData.get('contrasena') ?? '') })
  if (error) volver('/proyecto/login', 'error', 'Correo o contraseña incorrectos')
  await olvidarProyecto()
  if (!(await accesosProyecto()).length) {
    await supabase.auth.signOut()
    volver('/proyecto/login', 'error', 'Esa cuenta no pertenece a un proyecto activo')
  }
  redirect('/proyecto')
}

/** Abre uno de los proyectos de la cuenta (al entrar o desde el menú). */
export async function elegirProyecto(formData: FormData) {
  const id = Number(txt(formData, 'proyecto'))
  if (!(await accesosProyecto()).some((a) => a.proyecto.id === id)) volver('/proyecto/elegir', 'error', 'Elige uno de tus proyectos')
  // Legible en el navegador a propósito: así cada pestaña nota si se cambió de proyecto en otra.
  ;(await cookies()).set(COOKIE_PROYECTO, String(id), { path: '/proyecto', sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30 })
  refrescar()
  redirect('/proyecto')
}

export async function cerrarSesionProyecto() {
  await olvidarProyecto()
  await (await createClient()).auth.signOut()
  redirect('/proyecto/login')
}

/* ---------- Piezas ---------- */
export async function guardarMargen(formData: FormData) {
  const { proyecto } = await exigirAdminProyecto()
  const margen = Number(txt(formData, 'margen'))
  if (!Number.isFinite(margen) || margen < 0 || margen > 900) volver('/proyecto/piezas', 'error', 'Escribe un porcentaje entre 0 y 900')
  const { error } = await createAdminClient().from('proyectos').update({ margen_pct: margen }).eq('id', proyecto.id)
  if (error) volver('/proyecto/piezas', 'error', error.message)
  refrescar()
  volver('/proyecto/piezas', 'ok', 'Margen general actualizado')
}

type Respuesta = { ok: true; url?: string } | { ok: false; error: string }

/** Precio propio de una pieza (null = vuelve al margen general). */
export async function guardarPrecio(productoId: number, precio: number | null): Promise<Respuesta> {
  const { proyecto } = await exigirAdminProyecto()
  const [pieza] = await cargarPiezas(proyecto.id, { ids: [productoId] })
  if (!pieza) return { ok: false, error: 'La pieza ya no está disponible' }
  if (precio != null && !(Number.isFinite(precio) && precio >= pieza.precio_ariga)) return { ok: false, error: `El mínimo es Q ${pieza.precio_ariga.toFixed(2)}` }
  const { error } = await createAdminClient().from('proyecto_piezas')
    .upsert({ proyecto_id: proyecto.id, producto_id: productoId, precio, oculta: pieza.oculta })
  if (error) return { ok: false, error: error.message }
  refrescar()
  return { ok: true }
}

export async function ocultarPiezas(productos: number[], oculta: boolean): Promise<Respuesta> {
  const { proyecto } = await exigirAdminProyecto()
  const piezas = await cargarPiezas(proyecto.id, { ids: productos })
  if (!piezas.length) return { ok: false, error: 'Las piezas ya no están disponibles' }
  const { error } = await createAdminClient().from('proyecto_piezas')
    .upsert(piezas.map((p) => ({ proyecto_id: proyecto.id, producto_id: p.id, precio: p.precio_propio, oculta })))
  if (error) return { ok: false, error: error.message }
  refrescar()
  return { ok: true }
}

/** Enlace público de una sola pieza: se crea la primera vez y después se reutiliza. */
export async function enlaceDePieza(productoId: number): Promise<Respuesta> {
  const { proyecto, usuario } = await exigirProyecto()
  const [pieza] = await cargarPiezas(proyecto.id, { ids: [productoId] })
  if (!pieza) return { ok: false, error: 'La pieza ya no está disponible' }
  if (pieza.oculta) return { ok: false, error: 'La pieza está oculta: muéstrala para compartirla' }
  const admin = createAdminClient()
  const { data: previo } = await admin.from('proyecto_catalogos').select('token')
    .eq('proyecto_id', proyecto.id).eq('tipo', 'pieza').eq('activo', true).contains('productos_ids', [productoId]).limit(1).maybeSingle()
  const token = previo?.token ?? randomBytes(16).toString('hex')
  if (!previo) {
    const { error } = await admin.from('proyecto_catalogos')
      .insert({ proyecto_id: proyecto.id, token, nombre: pieza.nombre, tipo: 'pieza', productos_ids: [productoId], creado_por: usuario.id })
    if (error) return { ok: false, error: error.message }
  }
  return { ok: true, url: `${await obtenerUrlBase()}/p/${token}` }
}

/* ---------- Catálogos ---------- */
export async function crearCatalogo(formData: FormData) {
  const { proyecto, usuario } = await exigirProyecto()
  const R = '/proyecto/catalogos'
  const tipo = txt(formData, 'tipo')
  const nombre = opc(formData, 'nombre', 80)
  if (!nombre) volver(R, 'error', 'Ponle un nombre al catálogo')
  if (!['completo', 'categorias', 'seleccion'].includes(tipo)) volver(R, 'error', 'Elige qué incluye el catálogo')
  const categorias = tipo === 'categorias' ? ids(formData, 'categorias') : []
  let productos = tipo === 'seleccion' ? ids(formData, 'productos') : []
  if (tipo === 'categorias' && !categorias.length) volver(R, 'error', 'Elige al menos una categoría')
  if (tipo === 'seleccion') {
    productos = (await cargarPiezas(proyecto.id, { ids: productos })).map((p) => p.id)
    if (!productos.length) volver('/proyecto/piezas', 'error', 'Elige al menos una pieza disponible')
  }
  const vence = txt(formData, 'vence')
  const { error } = await createAdminClient().from('proyecto_catalogos').insert({
    proyecto_id: proyecto.id, token: randomBytes(16).toString('hex'), nombre, tipo, categorias_ids: categorias, productos_ids: productos,
    vence: /^\d{4}-\d{2}-\d{2}$/.test(vence) ? `${vence}T23:59:59-06:00` : null, creado_por: usuario.id,
  })
  if (error) volver(R, 'error', error.message)
  revalidatePath(R)
  volver(R, 'ok', 'Catálogo creado: ya puedes compartir su enlace')
}

export async function alternarCatalogo(formData: FormData) {
  const { proyecto } = await exigirProyecto()
  const activo = txt(formData, 'activo') === 'si'
  const { error } = await createAdminClient().from('proyecto_catalogos').update({ activo }).eq('id', Number(txt(formData, 'id'))).eq('proyecto_id', proyecto.id)
  if (error) volver('/proyecto/catalogos', 'error', error.message)
  revalidatePath('/proyecto/catalogos')
  volver('/proyecto/catalogos', 'ok', activo ? 'Catálogo activado' : 'Catálogo desactivado: su enlace ya no abre')
}

/* ---------- Pedidos y ventas ---------- */
export async function rechazarPedido(formData: FormData) {
  const { proyecto } = await exigirProyecto()
  const R = '/proyecto/pedidos'
  const { data, error } = await createAdminClient().from('proyecto_pedidos')
    .update({ estado: 'rechazado', motivo_rechazo: opc(formData, 'motivo'), fecha_resolucion: new Date().toISOString() })
    .eq('id', Number(txt(formData, 'id'))).eq('proyecto_id', proyecto.id).eq('estado', 'pendiente').select('id')
  if (error) volver(R, 'error', error.message)
  if (!data?.length) volver(R, 'error', 'Este pedido ya fue atendido')
  refrescar()
  volver(R, 'ok', 'Pedido rechazado')
}

export type VentaNueva = {
  pedidoId: number | null
  cliente: { nombre: string; telefono: string; entrega: string; direccion: string; ciudad: string; metodo_pago: string; notas: string }
  lineas: { id: number; cantidad: number; precio: number }[]
}

/** Registra la venta y descuenta el inventario de ARIGA en la misma operación. Los precios se validan en la base. */
export async function registrarVenta(v: VentaNueva): Promise<{ error: string } | void> {
  const { proyecto, usuario } = await exigirProyecto()
  const { data, error } = await createAdminClient().rpc('fn_proyecto_vender', {
    p_proyecto_id: proyecto.id, p_usuario_id: usuario.id, p_cliente: v.cliente, p_pedido_id: v.pedidoId,
    p_lineas: v.lineas.map(({ id, cantidad, precio }) => ({ id, cantidad, precio })),
  })
  if (error) return { error: error.message }
  refrescar()
  volver('/proyecto/ventas', 'ok', `Venta #${(data as { numero: number }).numero} registrada: el inventario ya se descontó`)
}

/* ---------- Mi marca ---------- */
const BUCKET = 'astro-proyectos'
const MAX = 5 * 1024 * 1024
const M = '/proyecto/marca'

async function subirImagen(proyectoId: number, archivo: File, lado: number, formato: 'png' | 'webp') {
  if (archivo.size > MAX) volver(M, 'error', `"${archivo.name}" supera 5 MB`)
  let datos: Buffer
  try {
    const s = sharp(Buffer.from(await archivo.arrayBuffer())).rotate().resize({ width: lado, height: lado, fit: 'inside', withoutEnlargement: true })
    datos = await (formato === 'png' ? s.png() : s.webp({ quality: 84 })).toBuffer()
  } catch {
    return volver(M, 'error', `"${archivo.name}" no es una imagen válida (usa PNG, JPG o WebP)`)
  }
  const ruta = `${proyectoId}/${Date.now()}-${randomBytes(4).toString('hex')}.${formato}`
  const admin = createAdminClient()
  const { error } = await admin.storage.from(BUCKET).upload(ruta, datos, { contentType: `image/${formato}`, cacheControl: '31536000' })
  if (error) volver(M, 'error', `No se pudo subir la imagen: ${error.message}`)
  return { ruta, url: admin.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl }
}

export async function subirLogo(formData: FormData) {
  const { proyecto } = await exigirAdminProyecto()
  const archivo = formData.get('logo')
  if (!(archivo instanceof File) || !archivo.size) volver(M, 'error', 'Elige un archivo de imagen')
  if (proyecto.logos.length >= 8) volver(M, 'error', 'Puedes tener hasta 8 logos: elimina uno para subir otro')
  const { ruta, url } = await subirImagen(proyecto.id, archivo as File, 1200, 'png')
  const admin = createAdminClient()
  const { data, error } = await admin.from('proyecto_logos').insert({ proyecto_id: proyecto.id, nombre: opc(formData, 'nombre', 60) ?? 'Logo', ruta, url }).select('id').single()
  if (error) return volver(M, 'error', error.message)
  // El primer logo se usa en todo hasta que elijan otra cosa.
  const nuevos = Object.fromEntries((['logo_id', 'logo_catalogo_id', 'logo_marca_agua_id'] as const).filter((k) => !proyecto[k]).map((k) => [k, data.id]))
  if (Object.keys(nuevos).length) await admin.from('proyectos').update(nuevos).eq('id', proyecto.id)
  refrescar()
  volver(M, 'ok', 'Logo agregado')
}

export async function eliminarLogo(formData: FormData) {
  const { proyecto } = await exigirAdminProyecto()
  const admin = createAdminClient()
  const { data } = await admin.from('proyecto_logos').delete().eq('id', Number(txt(formData, 'id'))).eq('proyecto_id', proyecto.id).select('ruta')
  if (data?.length) await admin.storage.from(BUCKET).remove(data.map((d) => d.ruta))
  refrescar()
  volver(M, 'ok', 'Logo eliminado')
}

export async function guardarMarca(formData: FormData) {
  const { proyecto } = await exigirAdminProyecto()
  const colores = (prefijo: string, campos: readonly { clave: string }[]) =>
    Object.fromEntries(campos.map((c) => [c.clave, txt(formData, `${prefijo}_${c.clave}`)]).filter(([, v]) => esHex(v)))
  const logo = (k: string) => proyecto.logos.find((l) => l.id === Number(txt(formData, k)))?.id ?? null
  const entrega = formData.getAll('entrega').map(String).filter((e) => e === 'envio' || e === 'retiro')
  if (!entrega.length) volver(M, 'error', 'Elige al menos una forma de entrega')
  const portada = formData.get('portada')
  const portada_url = portada instanceof File && portada.size
    ? (await subirImagen(proyecto.id, portada, 1600, 'webp')).url
    : formData.get('quitar_portada') === 'on' ? null : proyecto.portada_url
  const { error } = await createAdminClient().from('proyectos').update({
    colores: colores('ui', CAMPOS_INTERFAZ), colores_catalogo: colores('cat', CAMPOS_CATALOGO),
    marca_agua: leerMarcaAgua({ activa: formData.get('ma_activa') === 'on', posicion: txt(formData, 'ma_posicion'), opacidad: txt(formData, 'ma_opacidad'), tamano: txt(formData, 'ma_tamano') }),
    logo_id: logo('logo_id'), logo_catalogo_id: logo('logo_catalogo_id'), logo_marca_agua_id: logo('logo_marca_agua_id'),
    portada_url, slogan: opc(formData, 'slogan', 120), anuncio: opc(formData, 'anuncio', 120), telefono: opc(formData, 'telefono', 40),
    whatsapp: opc(formData, 'whatsapp', 40), direccion: opc(formData, 'direccion'), redes: opc(formData, 'redes', 120),
    entrega, fecha_actualizacion: new Date().toISOString(),
  }).eq('id', proyecto.id)
  if (error) volver(M, 'error', error.message)
  refrescar()
  volver(M, 'ok', 'Tu marca quedó guardada en la interfaz, los catálogos y las fotos')
}
