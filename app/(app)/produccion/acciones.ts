'use server'

import { revalidatePath } from 'next/cache'
import { subirFotoProducto } from '@/lib/imagenes-producto'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { obtenerUsuarioActual } from '@/lib/usuario'
import { prefijoDesdeCategoria } from '@/lib/productos'

const BUCKET = 'ariga-productos'

function aNumero(valor: FormDataEntryValue | null): number | null {
  const texto = String(valor ?? '').trim()
  if (!texto) return null
  const n = Number(texto.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function campoOpcional(formData: FormData, nombre: string): string | undefined {
  const texto = String(formData.get(nombre) ?? '').trim()
  return texto || undefined
}

function etiquetasDesdeTexto(valor: FormDataEntryValue | null): string[] {
  return String(valor ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
}

export async function crearPieza(formData: FormData) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }

  const nombre = String(formData.get('nombre') ?? '').trim()
  const publicar = formData.get('accion') === 'publicar'
  const tiendaDestinoId = aNumero(formData.get('tienda_destino_id'))
  const modoInventario = formData.get('modo_inventario') === 'por_cantidad' ? 'por_cantidad' : 'pieza_unica'
  // Cantidad inicial es opcional — sin ella, la referencia se crea y
  // publica con 0 unidades, para cargarle inventario después desde
  // CEDI. La columna solo admite null o > 0 (nunca 0 explícito), así
  // que un "0" escrito a mano se normaliza a "sin cantidad".
  const cantidadInicialCruda = modoInventario === 'por_cantidad' ? aNumero(formData.get('cantidad_inicial')) : null
  const cantidadInicial = cantidadInicialCruda != null && cantidadInicialCruda > 0 ? cantidadInicialCruda : null
  const categoriaId = aNumero(formData.get('categoria_id'))
  const nivelGananciaRaw = String(formData.get('nivel_ganancia') ?? '')
  const nivelGanancia = ['introduccion', 'socio_comercial', 'importacion'].includes(nivelGananciaRaw)
    ? nivelGananciaRaw
    : 'socio_comercial'

  if (!nombre) {
    redirect('/produccion/nueva?error=El%20nombre%20es%20obligatorio')
  }

  const atributos: Record<string, string> = {}
  const subcategoria = campoOpcional(formData, 'subcategoria')
  if (subcategoria) atributos.subcategoria = subcategoria
  const volumenMl = campoOpcional(formData, 'volumen_ml')
  if (volumenMl) atributos.volumen_ml = volumenMl
  const fragancia = campoOpcional(formData, 'fragancia')
  if (fragancia) atributos.fragancia = fragancia
  const talla = campoOpcional(formData, 'talla')
  if (talla) atributos.talla = talla
  const color = campoOpcional(formData, 'color')
  if (color) atributos.color = color
  const tela = campoOpcional(formData, 'tela')
  if (tela) atributos.tela = tela

  const supabase = await createClient()

  // GTQ por defecto (multi-moneda llegará con multi-país)
  const [{ data: moneda }, { data: categoria }] = await Promise.all([
    supabase.from('monedas').select('id').eq('codigo', 'GTQ').single(),
    categoriaId
      ? supabase.from('categorias').select('nombre').eq('id', categoriaId).maybeSingle()
      : Promise.resolve({ data: null }),
  ])

  const prefijo = prefijoDesdeCategoria(categoria?.nombre)
  const { count: existentes } = await supabase
    .from('productos')
    .select('id', { count: 'exact', head: true })
    .ilike('codigo', `${prefijo}-%`)

  let numero = (existentes ?? 0) + 1
  let codigo = `${prefijo}-${String(numero).padStart(4, '0')}`

  const datosBase = {
    nombre,
    descripcion: String(formData.get('descripcion') ?? '').trim() || null,
    categoria_id: categoriaId,
    material_id: aNumero(formData.get('material_id')),
    peso_gramos: aNumero(formData.get('peso_gramos')),
    kilataje: String(formData.get('kilataje') ?? '').trim() || null,
    piedras: String(formData.get('piedras') ?? '').trim() || null,
    costo_produccion: aNumero(formData.get('costo_produccion')),
    origen: formData.get('origen') === 'importado' ? 'importado' : 'local',
    nivel_ganancia: nivelGanancia,
    modo_inventario: modoInventario,
    cantidad_inicial: cantidadInicial,
    atributos,
    moneda_id: moneda?.id ?? null,
    creado_por: usuario.id,
    marca: campoOpcional(formData, 'marca') ?? null,
    coleccion: campoOpcional(formData, 'coleccion') ?? null,
    codigo_barras: campoOpcional(formData, 'codigo_barras') ?? null,
    etiquetas: etiquetasDesdeTexto(formData.get('etiquetas')),
    proveedor_id: aNumero(formData.get('proveedor_id')),
    referencia_proveedor: campoOpcional(formData, 'referencia_proveedor') ?? null,
    punto_reorden: aNumero(formData.get('punto_reorden')),
    en_catalogo: formData.get('en_catalogo') === 'on',
    // Fuera de joyería la casilla no aplica: se deja en «sí» por si cambia de categoría.
    en_proyectos: formData.has('en_proyectos_aplica') ? formData.get('en_proyectos') === 'on' : true,
  }

  let pieza: { id: number } | null = null
  let error: { code?: string; message: string } | null = null

  // Reintenta unas pocas veces solo si el código autogenerado choca
  // por una carrera de creación concurrente (muy poco probable).
  for (let intento = 0; intento < 5; intento++) {
    const resultado = await supabase
      .from('productos')
      .insert({ ...datosBase, codigo })
      .select('id')
      .single()

    if (!resultado.error) {
      pieza = resultado.data
      break
    }
    if (resultado.error.code === '23505') {
      numero++
      codigo = `${prefijo}-${String(numero).padStart(4, '0')}`
      continue
    }
    error = resultado.error
    break
  }

  if (!pieza) {
    redirect(`/produccion/nueva?error=${encodeURIComponent(error?.message ?? 'No se pudo crear el artículo')}`)
  }

  // El precio ya no se escribe a mano: si se indicó un costo, se
  // calcula de una vez (mejor esfuerzo — un borrador puede guardarse
  // sin costo todavía y fn_publicar_producto lo exigirá al publicar).
  if (datosBase.costo_produccion != null && datosBase.costo_produccion > 0) {
    await supabase.rpc('fn_recalcular_precio_producto', {
      p_producto_id: pieza.id,
      p_motivo: 'alta',
    })
  }

  // Subida de fotos: el storage se escribe desde el servidor (service role)
  // tras haber validado el rol arriba; el bucket es de lectura pública.
  const fotos = formData
    .getAll('fotos')
    .filter((f): f is File => f instanceof File && f.size > 0)

  if (fotos.length > 0) {
    const admin = createAdminClient()
    let orden = 0
    for (const foto of fotos) {
      const subida = await subirFotoProducto(admin, pieza.id, orden, foto)

      if (subida.url) {
        await supabase.from('producto_imagenes').insert({
          producto_id: pieza.id,
          url: subida.url,
          orden,
          es_principal: orden === 0,
        })
        orden++
      }
    }
  }

  // Publicar vuelve a ser un paso aparte, opcional: queda como
  // borrador por defecto para poder revisar costos primero. Solo si
  // se eligió "Guardar y publicar" se llama a fn_publicar_producto,
  // con la bodega destino elegida (o el CEDI principal si no se
  // indicó ninguna).
  if (publicar) {
    const { error: errorPublicar } = await supabase.rpc('fn_publicar_producto', {
      p_producto_id: pieza.id,
      p_tienda_destino_id: tiendaDestinoId,
    })
    if (errorPublicar) {
      revalidatePath('/produccion')
      redirect(
        `/produccion?aviso=${encodeURIComponent(
          `Artículo ${codigo} guardado como borrador; no se publicó: ${errorPublicar.message}`,
        )}`,
      )
    }
  }

  revalidatePath('/produccion')
  redirect(
    `/produccion?ok=${encodeURIComponent(
      publicar ? `Artículo ${codigo} publicado al CEDI` : `Artículo ${codigo} guardado como borrador`,
    )}`,
  )
}

/** Marca en qué catálogo se muestran los artículos; una casilla sin valor no cambia. Devuelve el error, si hubo. */
export async function guardarVisibilidad(ids: number[], cambio: { catalogo?: boolean; proyectos?: boolean }): Promise<string | null> {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') return 'No tienes permiso para este cambio'
  const { error } = await (await createClient()).rpc('fn_producto_visibilidad', {
    p_ids: ids.map(Number).slice(0, 500),
    p_catalogo: cambio.catalogo ?? null,
    p_proyectos: cambio.proyectos ?? null,
  })
  if (error) return error.message
  revalidatePath('/produccion')
  revalidatePath('/existencias', 'layout')
  revalidatePath('/catalogo', 'layout')
  return null
}

export async function eliminarPiezaBorrador(formData: FormData) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }

  const productoId = aNumero(formData.get('producto_id'))
  if (!productoId) redirect('/produccion')

  const supabase = await createClient()
  const { error } = await supabase.rpc('fn_eliminar_producto_borrador', {
    p_producto_id: productoId,
  })

  revalidatePath('/produccion')
  if (error) {
    redirect(`/produccion?aviso=${encodeURIComponent(error.message)}`)
  }
  redirect(`/produccion?ok=${encodeURIComponent('Artículo eliminado')}`)
}

export async function publicarPieza(formData: FormData) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }

  const productoId = aNumero(formData.get('producto_id'))
  if (!productoId) redirect('/produccion')

  const supabase = await createClient()
  const { error } = await supabase.rpc('fn_publicar_producto', {
    p_producto_id: productoId,
    p_tienda_destino_id: aNumero(formData.get('tienda_destino_id')),
  })

  revalidatePath('/produccion')
  if (error) {
    redirect(`/produccion?aviso=${encodeURIComponent(error.message)}`)
  }
  redirect(`/produccion?ok=${encodeURIComponent('Artículo publicado al CEDI')}`)
}

export async function publicarPiezasMasivo(productoIds: number[], tiendaDestinoId?: number | null) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }
  if (!Array.isArray(productoIds) || productoIds.length === 0) redirect('/produccion')

  const supabase = await createClient()
  let ok = 0
  let fallidos = 0
  for (const id of productoIds) {
    const { error } = await supabase.rpc('fn_publicar_producto', {
      p_producto_id: id,
      p_tienda_destino_id: tiendaDestinoId ?? null,
    })
    if (error) fallidos++
    else ok++
  }

  revalidatePath('/produccion')
  const mensaje = `${ok} artículo${ok !== 1 ? 's' : ''} publicado${ok !== 1 ? 's' : ''} al CEDI` +
    (fallidos > 0
      ? ` · ${fallidos} no se pudieron publicar (ficha incompleta: falta nombre o costo)`
      : '')
  redirect(`/produccion?${fallidos > 0 ? 'aviso' : 'ok'}=${encodeURIComponent(mensaje)}`)
}

export async function rechazarPiezasMasivo(productoIds: number[]) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }
  if (!Array.isArray(productoIds) || productoIds.length === 0) redirect('/produccion')

  const supabase = await createClient()
  let ok = 0
  let fallidos = 0
  for (const id of productoIds) {
    const { error } = await supabase.rpc('fn_eliminar_producto_borrador', { p_producto_id: id })
    if (error) fallidos++
    else ok++
  }

  revalidatePath('/produccion')
  const mensaje = `${ok} artículo${ok !== 1 ? 's' : ''} rechazado${ok !== 1 ? 's' : ''}` +
    (fallidos > 0 ? ` · ${fallidos} no se pudieron rechazar` : '')
  redirect(`/produccion?${fallidos > 0 ? 'aviso' : 'ok'}=${encodeURIComponent(mensaje)}`)
}

export async function agregarFotosPieza(formData: FormData) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }

  const productoId = aNumero(formData.get('producto_id'))
  if (!productoId) redirect('/produccion')
  const rutaRetorno = String(formData.get('ruta_retorno') ?? '').trim() || `/produccion/${productoId}/fotos`

  const fotos = formData
    .getAll('fotos')
    .filter((f): f is File => f instanceof File && f.size > 0)

  if (fotos.length === 0) {
    redirect(`${rutaRetorno}?error=${encodeURIComponent('Selecciona al menos una foto')}`)
  }

  const supabase = await createClient()
  const { count } = await supabase
    .from('producto_imagenes')
    .select('id', { count: 'exact', head: true })
    .eq('producto_id', productoId)

  const admin = createAdminClient()
  let orden = count ?? 0
  let subidas = 0
  let ultimoError: string | null = null
  for (const foto of fotos) {
    const subida = await subirFotoProducto(admin, productoId, orden, foto)

    if (!subida.url) {
      ultimoError = subida.error ?? 'No se pudo subir la foto'
      continue
    }

    const { error: errorFila } = await supabase.from('producto_imagenes').insert({
      producto_id: productoId,
      url: subida.url,
      orden,
      es_principal: orden === 0,
    })
    if (errorFila) {
      ultimoError = errorFila.message
      continue
    }
    orden++
    subidas++
  }

  revalidatePath(rutaRetorno)
  revalidatePath('/produccion')
  revalidatePath('/existencias')
  if (subidas === 0) {
    redirect(`${rutaRetorno}?error=${encodeURIComponent(ultimoError ?? 'No se pudo subir ninguna foto')}`)
  }
  if (ultimoError) {
    redirect(
      `${rutaRetorno}?ok=${encodeURIComponent(
        `${subidas} foto${subidas !== 1 ? 's' : ''} agregada${subidas !== 1 ? 's' : ''} · algunas fallaron: ${ultimoError}`,
      )}`,
    )
  }
  redirect(`${rutaRetorno}?ok=${encodeURIComponent('Fotos agregadas')}`)
}

export async function eliminarFotoPieza(formData: FormData) {
  const usuario = await obtenerUsuarioActual()
  if (usuario.rol !== 'produccion' && usuario.rol !== 'admin') {
    redirect('/inicio')
  }

  const productoId = aNumero(formData.get('producto_id'))
  const imagenId = aNumero(formData.get('imagen_id'))
  if (!productoId || !imagenId) redirect('/produccion')
  const rutaRetorno = String(formData.get('ruta_retorno') ?? '').trim() || `/produccion/${productoId}/fotos`

  const supabase = await createClient()
  const { error } = await supabase.from('producto_imagenes').delete().eq('id', imagenId)

  revalidatePath(rutaRetorno)
  revalidatePath('/existencias')
  if (error) redirect(`${rutaRetorno}?error=${encodeURIComponent(error.message)}`)
  redirect(`${rutaRetorno}?ok=${encodeURIComponent('Foto eliminada')}`)
}
