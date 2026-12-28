-- ============================================================
-- ASTRO — De dónde vienen los embajadores.
--
--   usuarios.departamento  lo pide el formulario público de registro (obligatorio);
--                          administración lo completa para quienes ya existían.
--   usuarios.municipio     opcional, texto libre.
--
-- Alimenta el mapa y el ranking del dashboard de embajadores registrados.
-- ============================================================
alter table public.usuarios
  add column if not exists departamento text,
  add column if not exists municipio text;

alter table public.usuarios drop constraint if exists usuarios_departamento_check;
alter table public.usuarios add constraint usuarios_departamento_check check (departamento in (
  'Alta Verapaz', 'Baja Verapaz', 'Chimaltenango', 'Chiquimula', 'El Progreso', 'Escuintla', 'Guatemala', 'Huehuetenango',
  'Izabal', 'Jalapa', 'Jutiapa', 'Petén', 'Quetzaltenango', 'Quiché', 'Retalhuleu', 'Sacatepéquez', 'San Marcos', 'Santa Rosa',
  'Sololá', 'Suchitepéquez', 'Totonicapán', 'Zacapa', 'Fuera de Guatemala'));

-- Verificación: 2 columnas nuevas
select count(*) as columnas from information_schema.columns
where table_schema = 'public' and table_name = 'usuarios' and column_name in ('departamento', 'municipio');
