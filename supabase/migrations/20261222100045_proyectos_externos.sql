-- ============================================================
-- ASTRO — Proyectos: sucursales externas que ARIGA surte de joyería.
--
--   proyectos            la empresa externa: marca (colores de su interfaz y de
--                        su catálogo, logos, marca de agua), precio y contacto.
--   proyecto_logos       sus logos; elige cuál va en la interfaz, en el catálogo
--                        y en la marca de agua de las fotos.
--   proyecto_usuarios    sus cuentas. NO son usuarios de ASTRO: no están en
--                        public.usuarios, así que no tienen rol ni permisos.
--   proyecto_piezas      precio propio u ocultar una pieza.
--   proyecto_catalogos   enlaces públicos (/p/<token>): completo, por categorías,
--                        selección o una sola pieza.
--   proyecto_pedidos     lo que el cliente final envía desde el enlace.
--   proyecto_ventas      la venta del proyecto a su cliente (precio al público).
--
-- Cada venta de un proyecto crea a la vez la venta de ARIGA (canal
-- «proyecto», al precio de ARIGA, por cobrar), que descuenta el inventario y
-- alimenta Kardex, cuentas por cobrar, contabilidad y logística sin duplicar.
--
-- El portal trabaja solo desde el servidor (llave de servicio) y siempre con el
-- proyecto de la sesión: las cuentas de proyecto no leen estas tablas directo.
-- Precio: libre, con mínimo = precio de ARIGA (menos el descuento del proyecto).
-- ============================================================

-- ------------------------------------------------------------
-- 1. Permiso de administración
-- ------------------------------------------------------------
insert into public.permisos (modulo, accion, descripcion) values
  ('proyectos', 'gestionar', 'Crear proyectos externos, sus usuarios y descuento, y registrar sus liquidaciones')
on conflict (modulo, accion) do nothing;

insert into public.roles_permisos (rol_id, permiso_id)
select r.id, p.id from public.roles r, public.permisos p
where r.nombre = 'admin' and p.modulo = 'proyectos' and p.accion = 'gestionar'
on conflict (rol_id, permiso_id) do nothing;

-- ------------------------------------------------------------
-- 2. Tablas
-- ------------------------------------------------------------
create table public.proyectos (
  id bigint generated always as identity primary key,
  nombre text not null check (btrim(nombre) <> ''),
  activo boolean not null default true,
  responsable_id bigint not null references public.usuarios (id),  -- quién lo atiende en ARIGA (vendedor de sus ventas)
  cliente_id bigint references public.clientes (id),               -- el proyecto como cliente de ARIGA (cuentas por cobrar)
  descuento_pct numeric(5,2) not null default 0 check (descuento_pct >= 0 and descuento_pct < 100),
  margen_pct numeric(6,2) not null default 0 check (margen_pct >= 0 and margen_pct <= 900),
  -- Marca
  colores jsonb not null default '{}'::jsonb check (jsonb_typeof(colores) = 'object'),
  colores_catalogo jsonb not null default '{}'::jsonb check (jsonb_typeof(colores_catalogo) = 'object'),
  marca_agua jsonb not null default '{}'::jsonb check (jsonb_typeof(marca_agua) = 'object'),
  logo_id bigint,
  logo_catalogo_id bigint,
  logo_marca_agua_id bigint,
  portada_url text,
  -- Datos que ve el cliente final
  slogan text,
  anuncio text,
  telefono text,
  whatsapp text,
  direccion text,
  redes text,
  entrega text[] not null default '{envio,retiro}' check (entrega <@ '{envio,retiro}'::text[] and cardinality(entrega) > 0),
  creado_por bigint references public.usuarios (id),
  fecha_creacion timestamptz not null default now(),
  fecha_actualizacion timestamptz not null default now()
);

create table public.proyecto_logos (
  id bigint generated always as identity primary key,
  proyecto_id bigint not null references public.proyectos (id) on delete cascade,
  nombre text not null,
  url text not null,
  ruta text not null,
  fecha_creacion timestamptz not null default now()
);
create index idx_proyecto_logos on public.proyecto_logos (proyecto_id);
alter table public.proyectos
  add foreign key (logo_id) references public.proyecto_logos (id) on delete set null,
  add foreign key (logo_catalogo_id) references public.proyecto_logos (id) on delete set null,
  add foreign key (logo_marca_agua_id) references public.proyecto_logos (id) on delete set null;

create table public.proyecto_usuarios (
  id bigint generated always as identity primary key,
  proyecto_id bigint not null references public.proyectos (id),
  auth_uid uuid not null unique,
  nombre text not null,
  correo text not null unique,
  rol text not null default 'administrador' check (rol in ('administrador', 'vendedor')),
  activo boolean not null default true,
  fecha_creacion timestamptz not null default now()
);
create index idx_proyecto_usuarios on public.proyecto_usuarios (proyecto_id);

create table public.proyecto_piezas (
  proyecto_id bigint not null references public.proyectos (id) on delete cascade,
  producto_id bigint not null references public.productos (id) on delete cascade,
  precio numeric(12,2) check (precio > 0),
  oculta boolean not null default false,
  primary key (proyecto_id, producto_id)
);

create table public.proyecto_catalogos (
  id bigint generated always as identity primary key,
  proyecto_id bigint not null references public.proyectos (id),
  token text not null unique check (token ~ '^[a-f0-9]{32}$'),
  nombre text not null check (btrim(nombre) <> ''),
  tipo text not null check (tipo in ('completo', 'categorias', 'seleccion', 'pieza')),
  categorias_ids bigint[] not null default '{}',
  productos_ids bigint[] not null default '{}',
  activo boolean not null default true,
  vence timestamptz,
  visitas int not null default 0,
  creado_por bigint references public.proyecto_usuarios (id),
  fecha_creacion timestamptz not null default now(),
  check (tipo <> 'categorias' or cardinality(categorias_ids) > 0),
  check (tipo not in ('seleccion', 'pieza') or cardinality(productos_ids) > 0)
);
create index idx_proyecto_catalogos on public.proyecto_catalogos (proyecto_id);

create table public.proyecto_pedidos (
  id bigint generated always as identity primary key,
  proyecto_id bigint not null references public.proyectos (id),
  numero int not null,
  catalogo_id bigint references public.proyecto_catalogos (id),
  cliente_nombre text not null,
  cliente_telefono text not null,
  entrega text not null check (entrega in ('envio', 'retiro')),
  direccion text,
  ciudad text,
  notas text,
  lineas jsonb not null check (jsonb_typeof(lineas) = 'array'),
  total numeric(12,2) not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmado', 'rechazado')),
  motivo_rechazo text,
  fecha_creacion timestamptz not null default now(),
  fecha_resolucion timestamptz,
  unique (proyecto_id, numero)
);

create table public.proyecto_ventas (
  id bigint generated always as identity primary key,
  proyecto_id bigint not null references public.proyectos (id),
  numero int not null,
  venta_id bigint not null unique references public.ventas (id),
  pedido_id bigint unique references public.proyecto_pedidos (id),
  usuario_id bigint references public.proyecto_usuarios (id),
  cliente_nombre text not null,
  cliente_telefono text,
  entrega text not null check (entrega in ('ariga', 'sucursal')),
  direccion text,
  ciudad text,
  metodo_pago text,
  notas text,
  lineas jsonb not null check (jsonb_typeof(lineas) = 'array'),
  total numeric(12,2) not null,
  total_ariga numeric(12,2) not null,
  estado text not null default 'confirmada' check (estado in ('confirmada', 'anulada')),
  fecha_creacion timestamptz not null default now(),
  unique (proyecto_id, numero)
);
create index idx_proyecto_ventas_fecha on public.proyecto_ventas (proyecto_id, fecha_creacion desc);

-- Ventas de ARIGA con canal «proyecto»
alter table public.ventas add column if not exists proyecto_id bigint references public.proyectos (id);
create index if not exists idx_ventas_proyecto on public.ventas (proyecto_id) where proyecto_id is not null;
alter table public.ventas drop constraint if exists ventas_canal_check;
alter table public.ventas add constraint ventas_canal_check
  check (canal in ('tienda', 'asesor', 'embajador', 'link', 'mayorista', 'proyecto'));

insert into public.config_contable_eventos (clave, grupo, descripcion, cuenta_id, centro_costo_id, requiere_cuenta, orden)
select 'cc.proyecto', grupo, 'Ventas a proyectos externos', cuenta_id, centro_costo_id, requiere_cuenta, orden + 1
from public.config_contable_eventos where clave = 'cc.mayorista'
on conflict (clave) do nothing;

create trigger trg_auditar_proyectos after insert or update or delete on public.proyectos
  for each row execute function public.fn_auditar();
create trigger trg_auditar_proyecto_usuarios after insert or update or delete on public.proyecto_usuarios
  for each row execute function public.fn_auditar();

-- ------------------------------------------------------------
-- 3. Seguridad
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['proyectos', 'proyecto_logos', 'proyecto_usuarios', 'proyecto_piezas',
                           'proyecto_catalogos', 'proyecto_pedidos', 'proyecto_ventas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create policy sel_%1$s on public.%1$I for select to authenticated using ((select public.fn_tiene_permiso(''proyectos'', ''gestionar'')))', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

create policy ins_proyectos on public.proyectos for insert to authenticated
  with check ((select public.fn_tiene_permiso('proyectos', 'gestionar')));
create policy upd_proyectos on public.proyectos for update to authenticated
  using ((select public.fn_tiene_permiso('proyectos', 'gestionar')))
  with check ((select public.fn_tiene_permiso('proyectos', 'gestionar')));
grant insert, update on public.proyectos to authenticated;

-- Las cuentas de proyecto tienen sesión pero no son de ASTRO: varias tablas
-- internas (parámetros, metas, puntos, tiendas…) se podían leer con cualquier
-- sesión. Política restrictiva: exige ser usuario de ASTRO. Nada cambia para la red.
do $$
declare r record;
begin
  for r in
    select distinct tablename from pg_policies
    where schemaname = 'public' and permissive = 'PERMISSIVE' and cmd in ('SELECT', 'ALL')
      and qual = 'true' and 'authenticated' = any (roles) and not ('anon' = any (roles))
  loop
    execute format('drop policy if exists solo_usuarios_astro on public.%I', r.tablename);
    execute format('create policy solo_usuarios_astro on public.%I as restrictive for select to authenticated using ((select public.fn_usuario_id()) is not null)', r.tablename);
  end loop;
end $$;

insert into storage.buckets (id, name, public) values ('astro-proyectos', 'astro-proyectos', true)
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 4. Piezas de un proyecto (solo joyería, solo disponibles)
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

-- ------------------------------------------------------------
-- 5. Pedido del cliente final (desde el enlace): no descuenta inventario
-- ------------------------------------------------------------
create or replace function public.fn_proyecto_pedir(p_token text, p_cliente jsonb, p_lineas jsonb)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  k public.proyecto_catalogos%rowtype;
  pr public.proyectos%rowtype;
  l record;
  v_pieza record;
  v_lineas jsonb := '[]'::jsonb;
  v_total numeric := 0;
  v_numero int;
  v_nombre text := left(btrim(coalesce(p_cliente->>'nombre', '')), 120);
  v_telefono text := left(btrim(coalesce(p_cliente->>'telefono', '')), 40);
  v_entrega text := p_cliente->>'entrega';
  v_direccion text := nullif(left(btrim(coalesce(p_cliente->>'direccion', '')), 300), '');
  v_ciudad text := nullif(left(btrim(coalesce(p_cliente->>'ciudad', '')), 80), '');
begin
  select * into k from public.proyecto_catalogos where token = p_token and activo and (vence is null or vence > now());
  if not found then
    raise exception 'Este catálogo ya no está disponible';
  end if;
  -- El bloqueo del proyecto serializa la numeración y el tope de pedidos.
  select * into pr from public.proyectos where id = k.proyecto_id and activo for update;
  if not found then
    raise exception 'Este catálogo ya no está disponible';
  end if;
  if v_nombre = '' or length(regexp_replace(v_telefono, '\D', '', 'g')) < 8 then
    raise exception 'Escribe tu nombre y un teléfono de 8 dígitos';
  end if;
  if v_entrega is null or not (v_entrega = any (pr.entrega)) then
    raise exception 'Elige una forma de entrega';
  end if;
  if v_entrega = 'envio' and (v_direccion is null or v_ciudad is null) then
    raise exception 'Escribe la dirección y la ciudad de envío';
  end if;
  if jsonb_typeof(p_lineas) is distinct from 'array' or jsonb_array_length(p_lineas) not between 1 and 100 then
    raise exception 'Tu pedido está vacío';
  end if;
  if (select count(*) from public.proyecto_pedidos where proyecto_id = pr.id and fecha_creacion > now() - interval '10 minutes') >= 30 then
    raise exception 'Hay muchos pedidos en este momento. Intenta de nuevo en unos minutos.';
  end if;

  for l in
    select (x->>'id')::bigint as id, sum((x->>'cantidad')::int)::int as cantidad
    from jsonb_array_elements(p_lineas) x group by 1 order by 1
  loop
    select * into v_pieza from public.fn_proyecto_piezas(pr.id, k.id, array[l.id]);
    if not found then
      raise exception 'Una de las piezas ya no está disponible. Actualiza la página para ver el catálogo al día.';
    end if;
    if l.cantidad is null or l.cantidad < 1 or l.cantidad > v_pieza.existencia then
      raise exception 'No hay suficientes unidades de "%". Ajusta la cantidad.', v_pieza.nombre;
    end if;
    v_lineas := v_lineas || jsonb_build_object('id', v_pieza.id, 'codigo', v_pieza.codigo, 'nombre', v_pieza.nombre,
                                               'cantidad', l.cantidad, 'precio', v_pieza.precio);
    v_total := v_total + v_pieza.precio * l.cantidad;
  end loop;

  select coalesce(max(numero), 0) + 1 into v_numero from public.proyecto_pedidos where proyecto_id = pr.id;
  insert into public.proyecto_pedidos
    (proyecto_id, numero, catalogo_id, cliente_nombre, cliente_telefono, entrega, direccion, ciudad, notas, lineas, total)
  values
    (pr.id, v_numero, k.id, v_nombre, v_telefono, v_entrega,
     case when v_entrega = 'envio' then v_direccion end, case when v_entrega = 'envio' then v_ciudad end,
     nullif(left(btrim(coalesce(p_cliente->>'notas', '')), 500), ''), v_lineas, v_total);
  return jsonb_build_object('numero', v_numero, 'total', v_total);
end;
$$;

-- ------------------------------------------------------------
-- 6. Venta del proyecto: descuenta el inventario de ARIGA al instante
-- ------------------------------------------------------------
create or replace function public.fn_proyecto_vender(
  p_proyecto_id bigint,
  p_usuario_id bigint,
  p_cliente jsonb,      -- nombre, telefono, entrega (ariga|sucursal), direccion, ciudad, metodo_pago, notas
  p_lineas jsonb,       -- [{id, cantidad, precio}] precio al público
  p_pedido_id bigint default null
)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  pr public.proyectos%rowtype;
  v_ped public.proyecto_pedidos%rowtype;
  l record;
  p public.productos%rowtype;
  v_pieza record;
  v_tienda bigint;
  v_lineas jsonb := '[]'::jsonb;
  v_total numeric := 0;
  v_total_ariga numeric := 0;
  v_precio numeric;
  v_venta bigint;
  v_pedido bigint;
  v_numero int;
  v_nombre text := left(btrim(coalesce(p_cliente->>'nombre', '')), 120);
  v_telefono text := nullif(left(btrim(coalesce(p_cliente->>'telefono', '')), 40), '');
  v_entrega text := p_cliente->>'entrega';
  v_direccion text := nullif(left(btrim(coalesce(p_cliente->>'direccion', '')), 300), '');
  v_ciudad text := nullif(left(btrim(coalesce(p_cliente->>'ciudad', '')), 80), '');
begin
  select * into pr from public.proyectos where id = p_proyecto_id and activo for update;
  if not found then
    raise exception 'El proyecto no está activo';
  end if;
  if not exists (select 1 from public.proyecto_usuarios where id = p_usuario_id and proyecto_id = pr.id and activo) then
    raise exception 'Tu usuario no puede vender en este proyecto';
  end if;
  if v_nombre = '' then
    raise exception 'Escribe el nombre del cliente';
  end if;
  if v_entrega is null or v_entrega not in ('ariga', 'sucursal') then
    raise exception 'Indica quién entrega la pieza';
  end if;
  if v_entrega = 'ariga' and (v_direccion is null or v_ciudad is null or v_telefono is null) then
    raise exception 'Para que ARIGA envíe la pieza, escribe el teléfono, la dirección y la ciudad del cliente';
  end if;
  if jsonb_typeof(p_lineas) is distinct from 'array' or jsonb_array_length(p_lineas) not between 1 and 100 then
    raise exception 'Agrega al menos una pieza';
  end if;
  if p_pedido_id is not null then
    select * into v_ped from public.proyecto_pedidos where id = p_pedido_id and proyecto_id = pr.id for update;
    if not found or v_ped.estado <> 'pendiente' then
      raise exception 'Este pedido ya fue atendido';
    end if;
  end if;

  if pr.cliente_id is null then
    insert into public.clientes (nombre, telefono, direccion, vendedor_id)
    values (pr.nombre, pr.telefono, pr.direccion, pr.responsable_id) returning id into pr.cliente_id;
    update public.proyectos set cliente_id = pr.cliente_id where id = pr.id;
  end if;

  insert into public.ventas (vendedor_id, cliente_id, canal, proyecto_id, subtotal, total, moneda_id, estado)
  values (pr.responsable_id, pr.cliente_id, 'proyecto', pr.id, 0, 0, (select id from public.monedas where codigo = 'GTQ'), 'registrada')
  returning id into v_venta;

  for l in
    select (x->>'id')::bigint as id, sum((x->>'cantidad')::int)::int as cantidad, max((x->>'precio')::numeric) as precio
    from jsonb_array_elements(p_lineas) x group by 1 order by 1
  loop
    -- Bloquea la pieza antes de leer su disponibilidad: dos ventas simultáneas no la descuentan dos veces.
    select * into p from public.productos where id = l.id for update;
    select * into v_pieza from public.fn_proyecto_piezas(pr.id, null, array[l.id]);
    if not found then
      raise exception 'La pieza % ya no está disponible', coalesce(p.codigo, '#' || l.id);
    end if;
    if l.cantidad is null or l.cantidad < 1 or (p.modo_inventario = 'pieza_unica' and l.cantidad <> 1) then
      raise exception 'Cantidad inválida para %', p.codigo;
    end if;
    v_precio := round(coalesce(l.precio, v_pieza.precio), 2);
    if v_precio < v_pieza.precio_ariga then
      raise exception 'El precio de % no puede ser menor que el de ARIGA (Q %)', p.codigo, to_char(v_pieza.precio_ariga, 'FM999,999,990.00');
    end if;

    v_tienda := p.tienda_id;
    if p.modo_inventario = 'por_cantidad' then
      select ic.tienda_id into v_tienda from public.inventario_cantidad ic
        where ic.producto_id = p.id and ic.cantidad_disponible >= l.cantidad
        order by (ic.tienda_id = p.tienda_id) desc, ic.cantidad_disponible desc limit 1 for update;
      if not found then
        raise exception 'No hay suficiente existencia de %', p.codigo;
      end if;
      update public.inventario_cantidad set cantidad_disponible = cantidad_disponible - l.cantidad
        where producto_id = p.id and tienda_id = v_tienda;
      update public.productos set fecha_ultima_venta = now() where id = p.id;
    else
      update public.productos set estado = 'vendida', fecha_ultima_venta = now() where id = p.id;
    end if;

    insert into public.venta_detalles (venta_id, producto_id, precio, cantidad) values (v_venta, p.id, v_pieza.precio_ariga, l.cantidad);
    insert into public.movimientos_inventario (producto_id, tipo, tienda_origen_id, referencia, cantidad)
    values (p.id, 'venta', v_tienda, 'venta:' || v_venta, l.cantidad);

    v_lineas := v_lineas || jsonb_build_object('id', p.id, 'codigo', p.codigo, 'nombre', p.nombre, 'cantidad', l.cantidad,
                                               'precio', v_precio, 'precio_ariga', v_pieza.precio_ariga);
    v_total := v_total + v_precio * l.cantidad;
    v_total_ariga := v_total_ariga + v_pieza.precio_ariga * l.cantidad;
  end loop;

  update public.ventas set subtotal = v_total_ariga, total = v_total_ariga where id = v_venta;

  select coalesce(max(numero), 0) + 1 into v_numero from public.proyecto_ventas where proyecto_id = pr.id;
  insert into public.proyecto_ventas
    (proyecto_id, numero, venta_id, pedido_id, usuario_id, cliente_nombre, cliente_telefono, entrega, direccion, ciudad,
     metodo_pago, notas, lineas, total, total_ariga)
  values
    (pr.id, v_numero, v_venta, p_pedido_id, p_usuario_id, v_nombre, v_telefono, v_entrega,
     case when v_entrega = 'ariga' then v_direccion end, case when v_entrega = 'ariga' then v_ciudad end,
     nullif(left(btrim(coalesce(p_cliente->>'metodo_pago', '')), 60), ''), nullif(left(btrim(coalesce(p_cliente->>'notas', '')), 500), ''),
     v_lineas, v_total, v_total_ariga);
  if p_pedido_id is not null then
    update public.proyecto_pedidos set estado = 'confirmado', fecha_resolucion = now() where id = p_pedido_id;
  end if;

  -- ARIGA envía: entra a la torre de control. El cobro va en la liquidación del proyecto, no por comprobante.
  if v_entrega = 'ariga' then
    insert into public.pedidos (venta_id, estado, fecha_listo_despacho, direccion_entrega, ciudad, para_cliente,
                                nombre_destinatario, telefono_destinatario, referencia_entrega)
    values (v_venta, 'listo_para_despacho', now(), v_direccion, v_ciudad, true, v_nombre, v_telefono, 'Proyecto ' || pr.nombre)
    returning id into v_pedido;
    perform public.fn_registrar_evento_pedido(v_pedido, 'listo_para_despacho', 'Venta del proyecto ' || pr.nombre || ' (se cobra en su liquidación)');
    insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, url_destino)
    select distinct u.id, 'pedido_listo_despacho', 'Pedido listo para despacho',
           'El pedido #' || v_pedido || ' del proyecto ' || pr.nombre || ' está listo para preparar y enviar.', '/logistica'
    from public.usuarios u
    join public.roles_permisos rp on rp.rol_id = u.rol_id
    join public.permisos pm on pm.id = rp.permiso_id and pm.modulo = 'pedidos' and pm.accion = 'despachar'
    where u.activo;
  end if;

  insert into public.notificaciones (usuario_id, tipo, titulo, mensaje, url_destino)
  values (pr.responsable_id, 'venta_proyecto', 'Venta de proyecto',
          pr.nombre || ' vendió Q ' || to_char(v_total_ariga, 'FM999,999,990.00') || ' (precio ARIGA). El inventario ya se descontó.',
          '/admin/proyectos/' || pr.id);

  return jsonb_build_object('id', (select id from public.proyecto_ventas where venta_id = v_venta), 'numero', v_numero);
end;
$$;

-- Si ARIGA anula la venta, la del proyecto queda anulada también.
create or replace function public.fn_trg_proyecto_venta_anulada()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  update public.proyecto_ventas set estado = 'anulada' where venta_id = new.id;
  return null;
end;
$$;
create trigger trg_proyecto_venta_anulada after update of estado on public.ventas
  for each row when (new.canal = 'proyecto' and new.estado = 'anulada' and old.estado <> 'anulada')
  execute function public.fn_trg_proyecto_venta_anulada();

-- ------------------------------------------------------------
-- 7. Liquidación: el proyecto paga a ARIGA las ventas elegidas
-- ------------------------------------------------------------
create or replace function public.fn_proyecto_liquidar(
  p_proyecto_id bigint, p_ventas bigint[], p_metodo text, p_referencia text)
returns numeric
language plpgsql security definer
set search_path = public
as $$
declare
  v record;
  v_total numeric := 0;
  v_n int := 0;
begin
  if not public.fn_tiene_permiso('proyectos', 'gestionar') then
    raise exception 'No tienes permiso para liquidar proyectos';
  end if;
  if p_metodo is null or p_metodo not in ('transferencia', 'deposito') then
    raise exception 'El pago debe ser por transferencia o depósito';
  end if;
  if nullif(btrim(coalesce(p_referencia, '')), '') is null then
    raise exception 'Escribe el número de referencia del pago';
  end if;
  for v in
    select id, total from public.ventas
    where id = any (p_ventas) and proyecto_id = p_proyecto_id and estado = 'registrada'
    order by id for update
  loop
    insert into public.pagos (venta_id, metodo, monto, referencia, estado)
    values (v.id, p_metodo, v.total, btrim(p_referencia), 'confirmado');
    update public.ventas set estado = 'pagada' where id = v.id;
    v_total := v_total + v.total;
    v_n := v_n + 1;
  end loop;
  if v_n = 0 then
    raise exception 'Elige al menos una venta pendiente de pago';
  end if;
  return v_total;
end;
$$;

-- Permisos de ejecución: el portal y el catálogo van por el servidor.
revoke all on function public.fn_proyecto_piezas(bigint, bigint, bigint[]) from public, anon, authenticated;
revoke all on function public.fn_proyecto_pedir(text, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.fn_proyecto_vender(bigint, bigint, jsonb, jsonb, bigint) from public, anon, authenticated;
revoke all on function public.fn_trg_proyecto_venta_anulada() from public, anon, authenticated;
revoke all on function public.fn_proyecto_liquidar(bigint, bigint[], text, text) from public, anon;
grant execute on function public.fn_proyecto_piezas(bigint, bigint, bigint[]) to service_role;
grant execute on function public.fn_proyecto_pedir(text, jsonb, jsonb) to service_role;
grant execute on function public.fn_proyecto_vender(bigint, bigint, jsonb, jsonb, bigint) to service_role;
grant execute on function public.fn_proyecto_liquidar(bigint, bigint[], text, text) to authenticated;

-- Verificación: 7 tablas y las políticas restrictivas creadas (más de 0)
select (select count(*) from information_schema.tables where table_schema = 'public' and table_name like 'proyecto%') as tablas,
       (select count(*) from pg_policies where policyname = 'solo_usuarios_astro') as tablas_protegidas;
