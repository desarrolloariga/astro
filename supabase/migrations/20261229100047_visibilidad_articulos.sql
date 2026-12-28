-- ============================================================
-- ASTRO — En qué catálogo se muestra cada artículo.
--
--   productos.en_catalogo    se muestra en el catálogo de ASTRO (y en sus enlaces)
--   productos.en_proyectos   se muestra en el catálogo de los proyectos externos
--
-- Los dos empiezan en «sí»: nada cambia hasta que se desmarque un artículo.
-- Ocultar no toca el inventario ni las ventas ya hechas.
-- ============================================================
alter table public.productos
  add column if not exists en_catalogo boolean not null default true,
  add column if not exists en_proyectos boolean not null default true;

-- ------------------------------------------------------------
-- 1. Marcar o desmarcar (uno o varios). null = no cambia esa casilla.
-- ------------------------------------------------------------
create or replace function public.fn_producto_visibilidad(p_ids bigint[], p_catalogo boolean default null, p_proyectos boolean default null)
returns int
language plpgsql security definer
set search_path = public
as $$
declare
  n int;
begin
  if coalesce(public.fn_rol_actual(), '') not in ('admin', 'produccion') then
    raise exception 'No tienes permiso para cambiar dónde se muestra un artículo';
  end if;
  update public.productos
    set en_catalogo = coalesce(p_catalogo, en_catalogo), en_proyectos = coalesce(p_proyectos, en_proyectos)
    where id = any (p_ids) and activo;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.fn_producto_visibilidad(bigint[], boolean, boolean) from public, anon;
grant execute on function public.fn_producto_visibilidad(bigint[], boolean, boolean) to authenticated;

-- ------------------------------------------------------------
-- 2. Catálogo de ASTRO: lo de antes, más «en_catalogo»
-- ------------------------------------------------------------
create or replace view public.vw_catalogo as
select
  p.id,
  p.codigo,
  p.nombre,
  p.descripcion,
  p.categoria_id,
  c.nombre  as categoria,
  p.material_id,
  m.nombre  as material,
  p.peso_gramos,
  p.kilataje,
  p.piedras,
  coalesce(p.precio_descuento, p.precio_venta) as precio_venta,
  p.moneda_id,
  p.estado,
  p.tienda_id,
  t.nombre  as tienda,
  (select i.url from public.producto_imagenes i
     where i.producto_id = p.id
     order by i.es_principal desc, i.orden asc limit 1) as imagen_principal,
  (select coalesce(jsonb_agg(jsonb_build_object('url', i.url, 'orden', i.orden)
                             order by i.orden), '[]'::jsonb)
     from public.producto_imagenes i where i.producto_id = p.id) as imagenes,
  p.precio_venta as precio_lista,
  (p.precio_descuento is not null) as en_descuento,
  p.modo_inventario,
  case when p.modo_inventario = 'por_cantidad' then coalesce(ic.cantidad_disponible, 0) else null end as stock_disponible
from public.productos p
left join public.categorias c on c.id = p.categoria_id
left join public.materiales m on m.id = p.material_id
left join public.tiendas t on t.id = p.tienda_id
left join public.inventario_cantidad ic on ic.producto_id = p.id and ic.tienda_id = p.tienda_id
where p.activo
  and p.en_catalogo
  and (
    p.estado in ('disponible_cedi','disponible_tienda')
    or (p.estado = 'en_transito'
        and public.fn_parametro('politica_piezas_transito') = 'proximamente')
  )
  and (p.modo_inventario = 'pieza_unica' or coalesce(ic.cantidad_disponible, 0) > 0);

-- Enlaces compartidos (/c/<token>)
create or replace function public.fn_link_incluye_producto(p_link_id bigint, p_producto_id bigint)
returns boolean
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_link public.links_venta%rowtype;
  v_prod public.productos%rowtype;
  v_f jsonb;
  v_precio numeric;
begin
  select * into v_link from public.links_venta where id = p_link_id;
  if not found then
    return false;
  end if;

  -- Un artículo que no se muestra en el catálogo de ASTRO tampoco sale en sus enlaces.
  if not exists (select 1 from public.productos where id = p_producto_id and en_catalogo) then
    return false;
  end if;

  if v_link.tipo = 'catalogo' then
    return true;
  end if;

  if v_link.tipo in ('subconjunto','pieza') then
    return exists (select 1 from public.link_productos
                   where link_id = p_link_id and producto_id = p_producto_id);
  end if;

  -- filtrado
  select * into v_prod from public.productos where id = p_producto_id;
  if not found then
    return false;
  end if;
  v_f := coalesce(v_link.filtros, '{}'::jsonb);
  v_precio := coalesce(v_prod.precio_descuento, v_prod.precio_venta);

  if jsonb_array_length(coalesce(v_f->'categorias', '[]'::jsonb)) > 0
     and not coalesce((v_f->'categorias') @> to_jsonb(v_prod.categoria_id), false) then
    return false;
  end if;
  if jsonb_array_length(coalesce(v_f->'materiales', '[]'::jsonb)) > 0
     and not coalesce((v_f->'materiales') @> to_jsonb(v_prod.material_id), false) then
    return false;
  end if;
  if jsonb_array_length(coalesce(v_f->'kilatajes', '[]'::jsonb)) > 0
     and not (v_f->'kilatajes') @> to_jsonb(coalesce(v_prod.kilataje, '')) then
    return false;
  end if;
  if v_f ? 'precio_min' and jsonb_typeof(v_f->'precio_min') = 'number'
     and coalesce(v_precio, 0) < (v_f->>'precio_min')::numeric then
    return false;
  end if;
  if v_f ? 'precio_max' and jsonb_typeof(v_f->'precio_max') = 'number'
     and coalesce(v_precio, 0) > (v_f->>'precio_max')::numeric then
    return false;
  end if;

  return true;
end;
$$;

-- Carrito propio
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
  if not exists (select 1 from public.productos where id = p_producto_id and en_catalogo) then
    raise exception 'Este artículo no está en el catálogo';
  end if;
  perform public.fn_carrito_reservar_linea(public.fn_mi_carrito_abierto(true), p_producto_id, p_cantidad);
end;
$$;

-- ------------------------------------------------------------
-- 3. Catálogo de los proyectos: lo de antes, más «en_proyectos»
-- ------------------------------------------------------------
create or replace function public.fn_proyecto_piezas(
  p_proyecto_id bigint,
  p_catalogo_id bigint default null,   -- limita a lo que incluye ese enlace y quita las ocultas
  p_ids bigint[] default null
)
returns table (
  id bigint, codigo text, nombre text, descripcion text, categoria_id bigint, categoria text,
  material text, kilataje text, piedras text, peso_gramos numeric,
  fotos text[], existencia int, precio_ariga numeric, precio numeric, precio_propio numeric, oculta boolean,
  fecha timestamptz
)
language sql stable security definer
set search_path = public
as $$
  select b.id, b.codigo, b.nombre, b.descripcion, b.categoria_id, b.categoria, b.material, b.kilataje, b.piedras, b.peso_gramos,
         b.fotos, b.existencia, b.minimo,
         -- Precio propio, o el de ARIGA con el margen general redondeado a quetzal; nunca menos que el de ARIGA.
         greatest(coalesce(b.propio, case when b.margen > 0 then ceil(b.minimo * (1 + b.margen / 100)) else b.minimo end), b.minimo),
         b.propio, b.oculta, b.fecha
  from (
    select p.id, p.codigo, p.nombre, p.descripcion, p.categoria_id, c.nombre as categoria, m.nombre as material,
           p.kilataje, p.piedras, p.peso_gramos,
           array(select i.url from public.producto_imagenes i where i.producto_id = p.id order by i.es_principal desc, i.orden, i.id) as fotos,
           case when p.modo_inventario = 'por_cantidad'
                then (select coalesce(max(ic.cantidad_disponible), 0)::int from public.inventario_cantidad ic where ic.producto_id = p.id)
                else 1 end as existencia,
           round(coalesce(p.precio_descuento, p.precio_venta) * (1 - pr.descuento_pct / 100), 2) as minimo,
           pr.margen_pct as margen, pp.precio as propio, coalesce(pp.oculta, false) as oculta,
           coalesce(p.fecha_publicacion, p.fecha_creacion) as fecha
    from public.proyectos pr
    cross join public.productos p
    join public.categorias c on c.id = p.categoria_id and c.grupo = 'joyeria' and c.activo
    left join public.materiales m on m.id = p.material_id
    left join public.proyecto_piezas pp on pp.proyecto_id = pr.id and pp.producto_id = p.id
    left join public.proyecto_catalogos k on k.id = p_catalogo_id and k.proyecto_id = pr.id
    where pr.id = p_proyecto_id and pr.activo
      and p.en_proyectos
      and p.activo and p.estado in ('disponible_cedi', 'disponible_tienda')
      and coalesce(p.precio_descuento, p.precio_venta) > 0
      and (p_ids is null or p.id = any (p_ids))
      and (p_catalogo_id is null or (k.id is not null and not coalesce(pp.oculta, false) and (
            k.tipo = 'completo'
            or (k.tipo = 'categorias' and p.categoria_id = any (k.categorias_ids))
            or (k.tipo in ('seleccion', 'pieza') and p.id = any (k.productos_ids)))))
  ) b
  where b.existencia > 0
  order by b.fecha desc, b.id desc;
$$;

-- Verificación: 2 columnas nuevas y 4 reglas que ya las usan
select (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'productos' and column_name in ('en_catalogo', 'en_proyectos')) as columnas,
       (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('fn_link_incluye_producto', 'fn_agregar_a_mi_carrito', 'fn_proyecto_piezas') and prosrc ~ 'en_catalogo|en_proyectos')
       + (select count(*) from pg_views where schemaname = 'public' and viewname = 'vw_catalogo' and definition like '%en_catalogo%') as reglas;
