-- ============================================================
-- ASTRO — Rol «rrhh» (Recursos humanos): solo los módulos de Personal.
--
--   Permisos por defecto del rol:
--     rrhh.ver / editar / salarios / autorizar / finalizar
--     planilla.ver / gestionar   (aprobar y pagar quedan en administración
--                                 y contabilidad; se pueden conceder en Permisos)
--     contrataciones.ver
--
--   Lecturas puntuales que necesitan las pantallas de RRHH, sin abrir
--   contabilidad (son políticas adicionales; las existentes no cambian):
--     empresa_contable  encabezado de constancias, boletas y finiquitos (rrhh.ver)
--     centros_costo     centro de costo del colaborador               (rrhh.editar)
--     activos_fijos     equipo asignado al colaborador               (rrhh.editar)
--     usuarios          vincular el colaborador con su cuenta ASTRO   (rrhh.editar)
-- ============================================================

alter table public.roles drop constraint if exists roles_nombre_check;
alter table public.roles add constraint roles_nombre_check
  check (nombre in ('admin','coordinador','supervisor','asesor','embajador','tienda','produccion','contabilidad','logistica','mayorista','rrhh'));

insert into public.roles (nombre, descripcion)
values ('rrhh', 'Recursos humanos: colaboradores, vacaciones, planillas y liquidaciones')
on conflict (nombre) do nothing;

insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id
from (values
  ('rrhh', 'ver'), ('rrhh', 'editar'), ('rrhh', 'salarios'), ('rrhh', 'autorizar'), ('rrhh', 'finalizar'),
  ('planilla', 'ver'), ('planilla', 'gestionar'),
  ('contrataciones', 'ver')
) as base(modulo, accion)
join public.roles r on r.nombre = 'rrhh'
join public.permisos p on p.modulo = base.modulo and p.accion = base.accion
on conflict (rol_id, permiso_id) do nothing;

drop policy if exists sel_empresa_contable_rrhh on public.empresa_contable;
create policy sel_empresa_contable_rrhh on public.empresa_contable for select to authenticated
  using ((select public.fn_tiene_permiso('rrhh', 'ver')));

drop policy if exists sel_centros_costo_rrhh on public.centros_costo;
create policy sel_centros_costo_rrhh on public.centros_costo for select to authenticated
  using ((select public.fn_tiene_permiso('rrhh', 'editar')));

drop policy if exists sel_activos_fijos_rrhh on public.activos_fijos;
create policy sel_activos_fijos_rrhh on public.activos_fijos for select to authenticated
  using ((select public.fn_tiene_permiso('rrhh', 'editar')));

drop policy if exists sel_usuarios_rrhh on public.usuarios;
create policy sel_usuarios_rrhh on public.usuarios for select to authenticated
  using ((select public.fn_tiene_permiso('rrhh', 'editar')));

-- Verificación: 8 permisos del rol y 4 políticas nuevas
select (select count(*) from public.roles_permisos rp join public.roles r on r.id = rp.rol_id where r.nombre = 'rrhh') as permisos_rol,
       (select count(*) from pg_policies where policyname in
         ('sel_empresa_contable_rrhh', 'sel_centros_costo_rrhh', 'sel_activos_fijos_rrhh', 'sel_usuarios_rrhh')) as politicas;
