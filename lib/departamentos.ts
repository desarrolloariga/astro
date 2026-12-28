/** Departamentos de Guatemala, con la ubicación de su cabecera (para el mapa de registros). */
export const DEPARTAMENTOS: { nombre: string; lat: number; lng: number }[] = [
  { nombre: 'Alta Verapaz', lat: 15.47, lng: -90.37 }, { nombre: 'Baja Verapaz', lat: 15.1, lng: -90.32 },
  { nombre: 'Chimaltenango', lat: 14.66, lng: -90.82 }, { nombre: 'Chiquimula', lat: 14.8, lng: -89.54 },
  { nombre: 'El Progreso', lat: 14.85, lng: -90.07 }, { nombre: 'Escuintla', lat: 14.3, lng: -90.79 },
  { nombre: 'Guatemala', lat: 14.63, lng: -90.51 }, { nombre: 'Huehuetenango', lat: 15.32, lng: -91.47 },
  { nombre: 'Izabal', lat: 15.73, lng: -88.59 }, { nombre: 'Jalapa', lat: 14.63, lng: -89.99 },
  { nombre: 'Jutiapa', lat: 14.29, lng: -89.9 }, { nombre: 'Petén', lat: 16.93, lng: -89.89 },
  { nombre: 'Quetzaltenango', lat: 14.83, lng: -91.52 }, { nombre: 'Quiché', lat: 15.03, lng: -91.15 },
  { nombre: 'Retalhuleu', lat: 14.54, lng: -91.68 }, { nombre: 'Sacatepéquez', lat: 14.56, lng: -90.73 },
  { nombre: 'San Marcos', lat: 14.96, lng: -91.79 }, { nombre: 'Santa Rosa', lat: 14.28, lng: -90.3 },
  { nombre: 'Sololá', lat: 14.77, lng: -91.18 }, { nombre: 'Suchitepéquez', lat: 14.53, lng: -91.5 },
  { nombre: 'Totonicapán', lat: 14.91, lng: -91.36 }, { nombre: 'Zacapa', lat: 14.97, lng: -89.53 },
]
export const FUERA_DE_GUATEMALA = 'Fuera de Guatemala'
/** Valores que acepta usuarios.departamento (misma lista que la migración 046). */
export const OPCIONES_DEPARTAMENTO = [...DEPARTAMENTOS.map((d) => d.nombre), FUERA_DE_GUATEMALA]
