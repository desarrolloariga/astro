-- ============================================================
-- ASTRO — Embajadores preregistrados y elección de supervisora.
--
--   Rol «preregistro» (Embajador preregistrado): quien se registra con un
--   enlace público queda así mientras ASTRO no abre. Solo ve el catálogo
--   (con el aviso «Próximamente») y no puede apartar piezas ni pedir. El día
--   del lanzamiento se pasan a «embajador» desde Registro de embajadores.
--
--   enlaces_registro.rol_inicial        preregistro (por defecto) | embajador
--   enlaces_registro.supervisores_ids   supervisoras que el formulario ofrece
--                                       en su primera vista; la elegida queda
--                                       como superior del nuevo embajador.
-- ============================================================

alter table public.roles drop constraint if exists roles_nombre_check;
alter table public.roles add constraint roles_nombre_check
  check (nombre in ('admin','coordinador','supervisor','asesor','embajador','tienda','produccion','contabilidad','logistica','mayorista','rrhh','mercadeo','preregistro'));

insert into public.roles (nombre, descripcion)
values ('preregistro', 'Embajador preregistrado: solo ve el catálogo hasta el lanzamiento')
on conflict (nombre) do nothing;

insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id
from public.roles r
join public.permisos p on p.modulo = 'catalogo' and p.accion = 'ver'
where r.nombre = 'preregistro'
on conflict (rol_id, permiso_id) do nothing;

-- En la jerarquía cuelgan de una supervisora o de un asesor, como un embajador.
insert into public.jerarquia_roles_permitidos (rol_subordinado_id, rol_superior_id)
select sub.id, sup.id
from public.roles sub
join public.roles sup on sup.nombre in ('supervisor', 'asesor')
where sub.nombre = 'preregistro'
on conflict (rol_subordinado_id, rol_superior_id) do nothing;

alter table public.enlaces_registro
  add column if not exists rol_inicial text not null default 'preregistro' check (rol_inicial in ('preregistro', 'embajador')),
  add column if not exists supervisores_ids bigint[] not null default '{}';

-- Mismo cuerpo que en la migración 041; se recrea para que devuelva las columnas nuevas.
create or replace function public.fn_enlace_registro_usar(p_token text)
returns public.enlaces_registro
language plpgsql security definer
set search_path = public
as $$
declare
  e public.enlaces_registro%rowtype;
begin
  update public.enlaces_registro
    set usos = usos + 1
    where token = p_token and activo and (vence is null or vence > now()) and (cupo is null or usos < cupo)
    returning * into e;
  if not found then
    raise exception 'Este enlace de registro ya no está disponible';
  end if;
  return e;
end;
$$;
revoke all on function public.fn_enlace_registro_usar(text) from public, anon, authenticated;
grant execute on function public.fn_enlace_registro_usar(text) to service_role;

-- Mismo cuerpo que en la migración 043, ahora también para preregistrados.
create or replace function public.fn_agregar_a_mi_carrito(p_producto_id bigint, p_cantidad int default 1)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if not public.fn_tiene_permiso('catalogo', 'ver') then
    raise exception 'No tienes permiso para comprar desde el catálogo';
  end if;
  if public.fn_rol_actual() = 'mercadeo' then
    raise exception 'Tu cuenta de mercadeo puede ver el catálogo, pero no apartar piezas ni hacer pedidos';
  end if;
  if public.fn_rol_actual() = 'preregistro' then
    raise exception 'Muy pronto podrás comprar: te avisaremos el día del lanzamiento de ASTRO';
  end if;
  perform public.fn_carrito_reservar_linea(public.fn_mi_carrito_abierto(true), p_producto_id, p_cantidad);
end;
$$;

-- Verificación: 1 permiso, 2 reglas de jerarquía y las 2 columnas nuevas
select (select count(*) from public.roles_permisos rp join public.roles r on r.id = rp.rol_id where r.nombre = 'preregistro') as permisos_rol,
       (select count(*) from public.jerarquia_roles_permitidos j join public.roles r on r.id = j.rol_subordinado_id where r.nombre = 'preregistro') as reglas_jerarquia,
       (select count(*) from information_schema.columns where table_name = 'enlaces_registro' and column_name in ('rol_inicial', 'supervisores_ids')) as columnas;
