-- Séptima parte, después de supabase-6-tipos.sql: avisos en el móvil, solo para quien lleva la lista.
-- Un cambio en la lista deja un aviso en la cola y llama a la función «avisar» (herramientas/avisar), que lo manda.
-- Las claves y la ficha se crean aquí dentro y no salen de tablas cerradas: nunca deben escribirse en el repositorio.
begin;
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

create table public.avisos_ajustes (
  uno boolean primary key default true check (uno),
  ficha text not null default encode(extensions.gen_random_bytes(32), 'hex'), -- con ella se reconocen la base de datos y la función
  claves jsonb -- { publica, privada }: las crea la función la primera vez
);
insert into public.avisos_ajustes default values;

-- Un móvil que recibe avisos. dias: { "2027-01-05": "Reyes", … }, o nada si no los quiere. Si el móvil se quita, su aviso también
create table public.avisos_moviles (
  id uuid primary key default gen_random_uuid(),
  llave bytea not null unique references public.moviles (llave) on delete cascade,
  endpoint text not null, p256dh text not null, auth text not null,
  dias jsonb,
  ultimo_dia date
);
create table public.avisos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('puerta', 'ranking', 'dia', 'prueba')),
  persona uuid references public.personas on delete cascade,
  movil uuid references public.avisos_moviles on delete cascade,
  texto text,
  creado timestamptz not null default now(),
  tomado timestamptz,
  enviado timestamptz
);
create index avisos_persona on public.avisos (persona);
create index avisos_movil on public.avisos (movil);
alter table public.avisos_ajustes enable row level security;
alter table public.avisos_moviles enable row level security;
alter table public.avisos enable row level security;
revoke all on public.avisos_ajustes, public.avisos_moviles, public.avisos from public, anon, authenticated, service_role;

create function public.avisos_llamar() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://ztzxjxhannuwkkginyqv.supabase.co/functions/v1/avisar', body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-ficha', (select a.ficha from public.avisos_ajustes a)), timeout_milliseconds := 10000);
end $$;

-- Los móviles que cuentan: los de quien manda ahora mismo
create view public.avisos_destinos with (security_invoker = true) as
  select a.* from public.avisos_moviles a join public.moviles m on m.llave = a.llave join public.personas p on p.id = m.persona where p.jefe and p.estado = 'dentro';
revoke all on public.avisos_destinos from public, anon, authenticated, service_role;

create function public.avisos_apuntar() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.avisos_destinos) then
    if tg_op = 'INSERT' then
      insert into public.avisos (tipo, persona) values ('puerta', new.id); perform public.avisos_llamar();
    -- Quien sale y vuelve a entrar en el ranking no avisa cada vez
    elsif not new.jefe and not exists (select 1 from public.avisos a where a.tipo = 'ranking' and a.persona = new.id) then
      insert into public.avisos (tipo, persona) values ('ranking', new.id); perform public.avisos_llamar();
    end if;
  end if;
  return null;
exception when others then return null; -- un aviso que falla nunca impide entrar
end $$;
create trigger avisar_puerta after insert on public.personas for each row when (new.estado = 'espera') execute function public.avisos_apuntar();
create trigger avisar_ranking after update of ratos on public.personas for each row when (new.ratos and not old.ratos) execute function public.avisos_apuntar();

-- Lo que usa la app. que: 'mirar', 'poner' (y manda uno de prueba), 'renovar' o 'quitar'
create function public.acceso_avisos(secreto text, que text, movil jsonb default null, dias jsonb default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); ll bytea := public.acceso_llave(secreto); cual uuid;
begin
  if que = 'quitar' then delete from public.avisos_moviles a where a.llave = ll; return json_build_object('si', false); end if;
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que in ('poner', 'renovar') then
    if coalesce(movil ->> 'endpoint', '') !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/[!-~]+$' or length(movil ->> 'endpoint') > 1000
      or coalesce(movil #>> '{keys,p256dh}', '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(movil #>> '{keys,auth}', '') !~ '^[A-Za-z0-9_-]{22}$' then raise exception 'datos'; end if;
    if dias is not null and (jsonb_typeof(dias) <> 'object' or octet_length(dias::text) > 6000) then raise exception 'datos'; end if;
    insert into public.avisos_moviles as a (llave, endpoint, p256dh, auth, dias) values (ll, movil ->> 'endpoint', movil #>> '{keys,p256dh}', movil #>> '{keys,auth}', acceso_avisos.dias)
      on conflict (llave) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, dias = excluded.dias returning a.id into cual;
    delete from public.avisos_moviles a where a.endpoint = movil ->> 'endpoint' and a.id <> cual;
    if que = 'poner' then insert into public.avisos (tipo, movil) values ('prueba', cual); perform public.avisos_llamar(); end if;
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return json_build_object('clave', (select a.claves ->> 'publica' from public.avisos_ajustes a), 'si', exists (select 1 from public.avisos_moviles a where a.llave = ll));
end $$;

-- Lo que usa la función «avisar»
create function public.avisos_claves(ficha text, nuevas jsonb default null) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if nuevas is not null then update public.avisos_ajustes a set claves = nuevas where a.ficha = avisos_claves.ficha and a.claves is null; end if;
  return coalesce((select coalesce(a.claves, '{"falta": true}') from public.avisos_ajustes a where a.ficha = avisos_claves.ficha), '{}');
end $$;

-- Se queda con lo pendiente, para que no lo mande nadie más. Si no se da por enviado, a los dos minutos se puede volver a tomar
create function public.avisos_tomar(ficha text, ya boolean) returns json language plpgsql security definer set search_path = '' as $$
declare r json;
begin
  if not exists (select 1 from public.avisos_ajustes a where a.ficha = avisos_tomar.ficha) then raise exception 'permiso'; end if;
  with t as (
    update public.avisos a set tomado = now() where a.enviado is null and (a.tomado is null or a.tomado < now() - interval '2 minutes')
      and a.creado > now() - interval '1 day' and (a.tipo in ('prueba', 'dia')) = ya returning a.*)
  select coalesce(json_agg(json_build_object('id', t.id, 'tipo', t.tipo, 'movil', t.movil, 'texto', t.texto, 'nombre', p.nombre) order by t.id), '[]') into r
    from t left join public.personas p on p.id = t.persona;
  return json_build_object('avisos', r,
    'esperan', (select coalesce(json_agg(p.nombre order by p.pedido desc), '[]') from public.personas p where p.estado = 'espera'),
    'moviles', (select coalesce(json_agg(json_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.avisos_destinos d));
end $$;

create function public.avisos_fin(ficha text, hechos bigint[], muertos uuid[]) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.avisos_ajustes a where a.ficha = avisos_fin.ficha) then raise exception 'permiso'; end if;
  update public.avisos a set enviado = now() where a.id = any(hechos);
  delete from public.avisos_moviles a where a.id = any(muertos);
  return true;
end $$;

-- Cada cuarto de hora: el día señalado, a partir de las diez de la mañana, y lo que no se pudo mandar
create function public.avisos_repasar() returns void language plpgsql security definer set search_path = '' as $$
declare hoy timestamp := now() at time zone 'Europe/Madrid';
begin
  delete from public.avisos a where a.creado < now() - interval '30 days';
  if extract(hour from hoy) between 10 and 21 then
    with d as (update public.avisos_moviles a set ultimo_dia = hoy::date where a.dias ? hoy::date::text and a.ultimo_dia is distinct from hoy::date returning a.id, a.dias ->> hoy::date::text as texto)
    insert into public.avisos (tipo, movil, texto) select 'dia', d.id, d.texto from d;
  end if;
  if exists (select 1 from public.avisos a where a.enviado is null and a.creado > now() - interval '1 day' and (a.tomado is null or a.tomado < now() - interval '2 minutes'))
    and exists (select 1 from public.avisos_destinos) then perform public.avisos_llamar(); end if;
end $$;
select cron.schedule('avisos', '*/15 * * * *', 'select public.avisos_repasar()');

revoke execute on function public.avisos_llamar(), public.avisos_apuntar(), public.avisos_repasar(), public.acceso_avisos(text, text, jsonb, jsonb),
  public.avisos_claves(text, jsonb), public.avisos_tomar(text, boolean), public.avisos_fin(text, bigint[], uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.acceso_avisos(text, text, jsonb, jsonb) to anon;
grant execute on function public.avisos_claves(text, jsonb), public.avisos_tomar(text, boolean), public.avisos_fin(text, bigint[], uuid[]) to service_role;
select public.avisos_llamar(); -- crea las claves
commit;
