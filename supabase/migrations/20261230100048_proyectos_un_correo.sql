-- ============================================================
-- ASTRO — Un mismo correo puede entrar a varios proyectos.
--
-- Antes cada correo pertenecía a un solo proyecto. Ahora proyecto_usuarios
-- guarda un acceso por proyecto: la persona usa una sola contraseña, elige el
-- proyecto al entrar, y cada acceso conserva su tipo (administrador o vendedor)
-- y se activa o desactiva por separado. No cambia ninguna cuenta existente.
-- ============================================================
alter table public.proyecto_usuarios
  drop constraint if exists proyecto_usuarios_auth_uid_key,
  drop constraint if exists proyecto_usuarios_correo_key,
  drop constraint if exists proyecto_usuarios_proyecto_cuenta_key,
  drop constraint if exists proyecto_usuarios_proyecto_correo_key;

alter table public.proyecto_usuarios
  add constraint proyecto_usuarios_proyecto_cuenta_key unique (proyecto_id, auth_uid),
  add constraint proyecto_usuarios_proyecto_correo_key unique (proyecto_id, correo);

create index if not exists idx_proyecto_usuarios_cuenta on public.proyecto_usuarios (auth_uid);

-- Verificación: reglas_nuevas = 2, reglas_viejas = 0
select count(*) filter (where conname in ('proyecto_usuarios_proyecto_cuenta_key', 'proyecto_usuarios_proyecto_correo_key')) as reglas_nuevas,
       count(*) filter (where conname in ('proyecto_usuarios_auth_uid_key', 'proyecto_usuarios_correo_key')) as reglas_viejas
from pg_constraint where conrelid = 'public.proyecto_usuarios'::regclass;
