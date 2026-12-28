import 'server-only'
import { obtenerContexto } from '@/lib/contexto'
import { OPCIONES_DEPARTAMENTO } from '@/lib/departamentos'
import { createAdminClient } from '@/lib/supabase/admin'

/** La lista la ven administración (usuarios.crear) y mercadeo, que solo consulta: no entra a Usuarios. */
export async function accesoRegistrados() {
  const c = await obtenerContexto()
  const administra = c?.permisos.has('usuarios.crear') ?? false
  return { puede: administra || c?.usuario.rol === 'mercadeo', administra }
}

/** Estado de quien se registró por un formulario, según su rol actual. */
export const ESTADOS = [
  { valor: 'preregistro', etiqueta: 'Preregistrado' },
  { valor: 'embajador', etiqueta: 'Embajador' },
  { valor: 'inactivo', etiqueta: 'Desactivado' },
  { valor: 'otro', etiqueta: 'Cambió de rol' },
] as const
export type Estado = (typeof ESTADOS)[number]['valor']
export const etiquetaEstado = (e: Estado) => ESTADOS.find((x) => x.valor === e)!.etiqueta

export type Registrado = {
  id: number
  nombre: string
  correo: string
  telefono: string | null
  tipo: string | null
  departamento: string | null
  municipio: string | null
  registro: string
  ultimoIngreso: string | null
  superiorId: number | null
  superior: string
  enlaceId: number
  enlace: string
  estado: Estado
}

export type Filtros = { q: string; superior: number; enlace: number; departamento: string; estado: string; desde: string; hasta: string }

export function leerFiltros(p: Record<string, string | undefined>): Filtros {
  const dia = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')
  return {
    q: (p.q ?? '').trim().slice(0, 80), superior: Number(p.superior) || 0, enlace: Number(p.enlace) || 0,
    departamento: p.departamento === 'sin' || OPCIONES_DEPARTAMENTO.includes(p.departamento ?? '') ? p.departamento! : '',
    estado: ESTADOS.some((e) => e.valor === p.estado) ? p.estado! : '', desde: dia(p.desde), hasta: dia(p.hasta),
  }
}

export const consulta = (f: Partial<Filtros>) =>
  new URLSearchParams(Object.entries(f).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString()

export const diaGuatemala = (f: string) => new Date(f).toLocaleDateString('en-CA', { timeZone: 'America/Guatemala' })
const sinAcentos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * Todas las personas que crearon su cuenta desde un formulario público. Usa la llave de servicio
 * (el último ingreso vive en Auth): quien llama debe comprobar antes accesoRegistrados().
 */
export async function cargarRegistrados(): Promise<Registrado[]> {
  const admin = createAdminClient()
  type Fila = {
    id: number; auth_uid: string | null; nombre: string; correo: string; telefono: string | null; tipo_embajador: string | null; activo: boolean; departamento: string | null; municipio: string | null
    fecha_creacion: string; superior_id: number | null; enlace_registro_id: number
    rol: { nombre: string }; superior: { nombre: string } | null; enlace: { nombre: string } | null
  }
  const usuarios = async () => {
    const filas: Fila[] = []
    for (let i = 0; ; i += 1000) {
      const { data, error } = await admin.from('usuarios')
        .select('id, auth_uid, nombre, correo, telefono, tipo_embajador, departamento, municipio, activo, fecha_creacion, superior_id, enlace_registro_id, rol:rol_id ( nombre ), superior:superior_id ( nombre ), enlace:enlaces_registro!usuarios_enlace_registro_id_fkey ( nombre )')
        .not('enlace_registro_id', 'is', null).order('fecha_creacion', { ascending: false }).order('id', { ascending: false }).range(i, i + 999)
      if (error) throw new Error(error.message)
      filas.push(...(data as unknown as Fila[]))
      if (data.length < 1000) return filas
    }
  }
  const ingresos = async () => {
    const m = new Map<string, string>()
    for (let page = 1; ; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
      if (error) return m // El último ingreso es un dato extra: sin él la lista sigue sirviendo.
      for (const u of data.users) if (u.last_sign_in_at) m.set(u.id, u.last_sign_in_at)
      if (data.users.length < 1000) return m
    }
  }
  const [filas, ultimo] = await Promise.all([usuarios(), ingresos()])
  return filas.map((u) => ({
    id: u.id, nombre: u.nombre, correo: u.correo, telefono: u.telefono, tipo: u.tipo_embajador, departamento: u.departamento, municipio: u.municipio, registro: u.fecha_creacion,
    ultimoIngreso: (u.auth_uid && ultimo.get(u.auth_uid)) || null,
    superiorId: u.superior_id, superior: u.superior?.nombre ?? 'Sin asignar', enlaceId: u.enlace_registro_id, enlace: u.enlace?.nombre ?? '—',
    estado: !u.activo ? 'inactivo' : u.rol.nombre === 'preregistro' || u.rol.nombre === 'embajador' ? u.rol.nombre : 'otro',
  }))
}

/** Sin estado elegido se ven los embajadores; quien cambió de rol (p. ej. a supervisora) aparece solo al pedirlo. */
export function filtrar(todos: Registrado[], f: Filtros) {
  const q = sinAcentos(f.q)
  return todos.filter((r) =>
    (f.estado ? r.estado === f.estado : r.estado !== 'otro')
    && (!f.superior || r.superiorId === f.superior) && (!f.enlace || r.enlaceId === f.enlace)
    && (!f.departamento || (f.departamento === 'sin' ? !r.departamento : r.departamento === f.departamento))
    && (!f.desde || diaGuatemala(r.registro) >= f.desde) && (!f.hasta || diaGuatemala(r.registro) <= f.hasta)
    && (!q || sinAcentos(`${r.nombre} ${r.correo} ${r.telefono ?? ''}`).includes(q)))
}
