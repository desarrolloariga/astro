-- ============================================================
-- ASTRO — Rol «mercadeo»: configura la página del catálogo.
--
--   Permisos por defecto del rol:
--     catalogo.configurar  banners, novedades, barra de anuncios y bloques del inicio
--     catalogo.ver         ver el catálogo para revisar cómo queda lo publicado
--
--   Mercadeo solo mira el catálogo: no puede apartar piezas en un carrito
--   (y por lo tanto tampoco confirmar pedidos a su nombre). La pestaña
--   «Entrega» (hora de corte, CEDI y franjas) se oculta a este rol en la app.
-- ============================================================

alter table public.roles drop constraint if exists roles_nombre_check;
alter table public.roles add constraint roles_nombre_check
  check (nombre in ('admin','coordinador','supervisor','asesor','embajador','tienda','produccion','contabilidad','logistica','mayorista','rrhh','mercadeo'));

insert into public.roles (nombre, descripcion)
values ('mercadeo', 'Mercadeo: banners, novedades, anuncios y bloques de la página del catálogo')
on conflict (nombre) do nothing;

insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id
from (values ('catalogo', 'configurar'), ('catalogo', 'ver')) as base(modulo, accion)
join public.roles r on r.nombre = 'mercadeo'
join public.permisos p on p.modulo = base.modulo and p.accion = base.accion
on conflict (rol_id, permiso_id) do nothing;

-- Misma firma y cuerpo que en 20261021100001, más el bloqueo para mercadeo.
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
  perform public.fn_carrito_reservar_linea(public.fn_mi_carrito_abierto(true), p_producto_id, p_cantidad);
end;
$$;

-- Verificación: 2 permisos del rol
select (select count(*) from public.roles_permisos rp join public.roles r on r.id = rp.rol_id where r.nombre = 'mercadeo') as permisos_rol;
