-- Lista de quién puede usar la app. Se ejecuta una vez en el proyecto de Supabase.
-- Aquí no hay ningún secreto: el código de quien manda se guarda aparte, solo como huella (ver el final).
-- Las tablas están cerradas: desde la app solo se llega a ellas por las cuatro funciones del final, abiertas a «anon», que comprueban quién pregunta.

create table public.personas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 30),
  llave bytea not null unique,            -- huella del secreto que guarda cada móvil
  estado text not null default 'espera' check (estado in ('espera', 'dentro', 'fuera')),
  jefe boolean not null default false,
  pedido timestamptz not null default now()
);
create table public.mando (uno boolean primary key default true check (uno), huella bytea not null);
alter table public.personas enable row level security;
alter table public.mando enable row level security;
revoke all on public.personas, public.mando from public, anon, authenticated;

create function public.acceso_llave(secreto text) returns bytea language plpgsql immutable set search_path = '' as $$
begin
  if secreto is null or secreto !~ '^[0-9a-f]{64}$' then raise exception 'secreto'; end if;
  return sha256(convert_to(secreto, 'UTF8'));
end $$;

-- Cómo está mi acceso. A quien manda le dice además cuántas personas esperan
create function public.acceso_estado(secreto text) returns json language plpgsql stable security definer set search_path = '' as $$
declare p public.personas;
begin
  select * into p from public.personas where llave = public.acceso_llave(secreto);
  if not found then return json_build_object('estado', 'nada'); end if;
  if not p.jefe then return json_build_object('estado', p.estado); end if;
  return json_build_object('estado', p.estado, 'jefe', true, 'esperan',
    (select coalesce(json_agg(q.nombre order by q.pedido), '[]') from public.personas q where q.estado = 'espera'));
end $$;

create function public.acceso_nombre(nombre text) returns text language plpgsql immutable set search_path = '' as $$
declare n text := btrim(regexp_replace(regexp_replace(coalesce(nombre, ''), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g'));
begin
  if char_length(n) not between 2 and 30 then raise exception 'nombre'; end if;
  return n;
end $$;

create function public.acceso_pedir(secreto text, nombre text) returns json language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.personas p where p.llave = public.acceso_llave(secreto)) then
    -- Tope para que nadie llene la lista
    if (select count(*) from public.personas p where p.estado = 'espera') >= 100 then raise exception 'lleno'; end if;
    insert into public.personas (nombre, llave) values (public.acceso_nombre(acceso_pedir.nombre), public.acceso_llave(secreto)) on conflict do nothing;
  end if;
  return public.acceso_estado(secreto);
end $$;

create function public.acceso_mandar(secreto text, nombre text, codigo text) returns json language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.mando m where m.huella = sha256(convert_to(coalesce(codigo, ''), 'UTF8'))) then raise exception 'codigo'; end if;
  insert into public.personas as p (nombre, llave, estado, jefe) values (public.acceso_nombre(acceso_mandar.nombre), public.acceso_llave(secreto), 'dentro', true)
    on conflict (llave) do update set nombre = excluded.nombre, estado = 'dentro', jefe = true;
  return public.acceso_estado(secreto);
end $$;

-- La lista entera, y de paso cambiarla. que: 'mirar', 'dentro', 'fuera' u 'olvidar'
create function public.acceso_lista(secreto text, que text default 'mirar', quien uuid default null) returns json language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.personas p where p.llave = public.acceso_llave(secreto) and p.jefe and p.estado = 'dentro') then raise exception 'permiso'; end if;
  if que in ('dentro', 'fuera') then update public.personas p set estado = que where p.id = quien and p.llave <> public.acceso_llave(secreto);
  elsif que = 'olvidar' then delete from public.personas p where p.id = quien and p.llave <> public.acceso_llave(secreto);
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  -- Quien sale o se olvida deja también de mandar
  if que = 'fuera' then update public.personas p set jefe = false where p.id = quien and p.llave <> public.acceso_llave(secreto); end if;
  return (select coalesce(json_agg(json_build_object('id', p.id, 'nombre', p.nombre, 'estado', p.estado, 'jefe', p.jefe, 'pedido', p.pedido, 'yo', p.llave = public.acceso_llave(secreto)) order by p.pedido), '[]') from public.personas p);
end $$;

revoke execute on function public.acceso_llave(text), public.acceso_nombre(text), public.acceso_estado(text), public.acceso_pedir(text, text), public.acceso_mandar(text, text, text), public.acceso_lista(text, text, uuid) from public, anon, authenticated;
grant execute on function public.acceso_estado(text), public.acceso_pedir(text, text), public.acceso_mandar(text, text, text), public.acceso_lista(text, text, uuid) to anon;

-- Código de quien manda: largo y al azar, sin escribirlo en el repositorio. Vale también para recuperar el mando desde otro móvil.
-- insert into public.mando (huella) values (sha256(convert_to('EL-CODIGO', 'UTF8'))) on conflict (uno) do update set huella = excluded.huella;
