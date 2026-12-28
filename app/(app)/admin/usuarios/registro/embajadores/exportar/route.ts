import { accesoRegistrados, cargarRegistrados, diaGuatemala, etiquetaEstado, filtrar, leerFiltros } from '@/lib/embajadores-registrados'
import { responderReporte } from '@/lib/reportes/respuesta'

const hora = (f: string) => new Date(f).toLocaleTimeString('es-GT', { timeZone: 'America/Guatemala', hour: '2-digit', minute: '2-digit', hour12: false })

/** Embajadores registrados por formulario, en Excel, con los mismos filtros de la pantalla. */
export async function GET(request: Request) {
  if (!(await accesoRegistrados()).puede) return new Response('Sin permiso', { status: 403 })
  const f = leerFiltros(Object.fromEntries(new URL(request.url).searchParams))
  const filas = filtrar(await cargarRegistrados(), f)
  const hoy = diaGuatemala(new Date().toISOString())
  const dia = (d: string) => d.split('-').reverse().join('/')
  return responderReporte({
    razonSocial: 'ASTRO', titulo: 'Embajadores registrados', sinCifras: true, orientacion: 'horizontal', nombreArchivo: `embajadores-registrados-${hoy}`,
    periodo: `${filas.length} personas · ${f.desde || f.hasta ? `registradas ${f.desde ? `desde el ${dia(f.desde)} ` : ''}${f.hasta ? `hasta el ${dia(f.hasta)}` : ''}`.trim() : `al ${dia(hoy)}`}`,
    columnas: [
      { titulo: 'Nombre', clave: 'nombre', ancho: 30 }, { titulo: 'Fecha de registro', clave: 'fecha', tipo: 'fecha', ancho: 13 }, { titulo: 'Hora', clave: 'hora', ancho: 8 },
      { titulo: 'Supervisora', clave: 'superior', ancho: 28 }, { titulo: 'Departamento', clave: 'departamento', ancho: 16 }, { titulo: 'Municipio', clave: 'municipio', ancho: 16 }, { titulo: 'WhatsApp', clave: 'telefono', ancho: 14 }, { titulo: 'Correo', clave: 'correo', ancho: 32 },
      { titulo: 'Tipo', clave: 'tipo', ancho: 7 }, { titulo: 'Estado', clave: 'estado', ancho: 15 }, { titulo: 'Formulario', clave: 'enlace', ancho: 20 }, { titulo: 'Último ingreso', clave: 'ultimo', tipo: 'fecha', ancho: 13 },
    ],
    filas: filas.map((r) => ({
      ...r, fecha: diaGuatemala(r.registro), hora: hora(r.registro), estado: etiquetaEstado(r.estado), ultimo: r.ultimoIngreso ? diaGuatemala(r.ultimoIngreso) : 'Nunca',
    })),
  }, 'xlsx')
}
