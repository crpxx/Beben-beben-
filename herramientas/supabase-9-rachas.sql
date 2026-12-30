-- Novena parte, después de supabase-8-chupitos.sql: el recordatorio de la racha, para cualquiera que esté dentro y lo active.
-- De cada móvil se guarda cuántos días seguidos lleva y cuál fue el último. Ni qué, ni cuánto, ni si ese día bebió.
-- Un móvil puede recibir lo de la lista (lista), el recordatorio (racha) o las dos cosas. Sin ninguna, su fila se borra.
begin;
alter table public.avisos_moviles
  add column lista boolean not null default true,
  add column racha integer check (racha between 0 and 100000), -- nada: sin recordatorio
  add column racha_hasta date,
  add column racha_dia date; -- el último día que se le recordó
alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check check (tipo in ('puerta', 'ranking', 'dia', 'prueba', 'racha'));

-- Los nombres de la puerta y del ranking, solo a quien manda y los ha pedido
create or replace view public.avisos_destinos with (security_invoker = true) as
  select a.* from public.avisos_moviles a join public.moviles m on m.llave = a.llave join public.personas p on p.id = m.persona where p.jefe and p.estado = 'dentro' and a.lista;
revoke all on public.avisos_destinos from public, anon, authenticated, service_role;

create function public.avisos_movil_vale(movil jsonb) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(movil ->> 'endpoint', '') ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/[!-~]+$' and length(movil ->> 'endpoint') <= 1000
    and coalesce(movil #>> '{keys,p256dh}', '') ~ '^[A-Za-z0-9_-]{87}$' and coalesce(movil #>> '{keys,auth}', '') ~ '^[A-Za-z0-9_-]{22}$' $$;

create or replace function public.acceso_avisos(secreto text, que text, movil jsonb default null, dias jsonb default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); ll bytea := public.acceso_llave(secreto); cual uuid;
begin
  if que = 'quitar' then
    delete from public.avisos_moviles a where a.llave = ll and a.racha is null;
    update public.avisos_moviles a set lista = false, dias = null where a.llave = ll;
    return json_build_object('si', false);
  end if;
  if yo.id is null or not yo.jefe or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que in ('poner', 'renovar') then
    if not public.avisos_movil_vale(movil) then raise exception 'datos'; end if;
    if dias is not null and (jsonb_typeof(dias) <> 'object' or octet_length(dias::text) > 6000) then raise exception 'datos'; end if;
    insert into public.avisos_moviles as a (llave, endpoint, p256dh, auth, dias) values (ll, movil ->> 'endpoint', movil #>> '{keys,p256dh}', movil #>> '{keys,auth}', acceso_avisos.dias)
      on conflict (llave) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, dias = excluded.dias, lista = true returning a.id into cual;
    delete from public.avisos_moviles a where a.endpoint = movil ->> 'endpoint' and a.id <> cual;
    if que = 'poner' then insert into public.avisos (tipo, movil) values ('prueba', cual); perform public.avisos_llamar(); end if;
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return json_build_object('clave', (select a.claves ->> 'publica' from public.avisos_ajustes a), 'si', exists (select 1 from public.avisos_moviles a where a.llave = ll and a.lista));
end $$;

-- Lo que usa la app. que: 'mirar', 'poner' (y manda uno de prueba), 'renovar', 'contar' (cómo va la racha) o 'quitar'
create function public.acceso_racha(secreto text, que text, movil jsonb default null, dias integer default 0, hasta date default null) returns json language plpgsql security definer set search_path = '' as $$
declare yo public.personas := public.acceso_de(secreto); ll bytea := public.acceso_llave(secreto); cual uuid;
begin
  if que = 'quitar' then
    delete from public.avisos_moviles a where a.llave = ll and not a.lista;
    update public.avisos_moviles a set racha = null, racha_hasta = null, racha_dia = null where a.llave = ll;
    return json_build_object('si', false);
  end if;
  if yo.id is null or yo.estado <> 'dentro' then raise exception 'permiso'; end if;
  if que in ('poner', 'renovar', 'contar') and (dias is null or dias not between 0 and 100000) then raise exception 'datos'; end if;
  if que = 'contar' then
    update public.avisos_moviles a set racha = acceso_racha.dias, racha_hasta = acceso_racha.hasta where a.llave = ll and a.racha is not null;
  elsif que in ('poner', 'renovar') then
    if not public.avisos_movil_vale(movil) then raise exception 'datos'; end if;
    insert into public.avisos_moviles as a (llave, endpoint, p256dh, auth, lista, racha, racha_hasta)
      values (ll, movil ->> 'endpoint', movil #>> '{keys,p256dh}', movil #>> '{keys,auth}', false, acceso_racha.dias, acceso_racha.hasta)
      on conflict (llave) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, racha = excluded.racha, racha_hasta = excluded.racha_hasta returning a.id into cual;
    delete from public.avisos_moviles a where a.endpoint = movil ->> 'endpoint' and a.id <> cual;
    -- Una prueba por minuto como mucho
    if que = 'poner' and not exists (select 1 from public.avisos a where a.movil = cual and a.tipo = 'prueba' and a.creado > now() - interval '1 minute') then
      insert into public.avisos (tipo, movil, texto) values ('prueba', cual, 'racha'); perform public.avisos_llamar();
    end if;
  elsif que is distinct from 'mirar' then raise exception 'que'; end if;
  return json_build_object('clave', (select a.claves ->> 'publica' from public.avisos_ajustes a), 'si', exists (select 1 from public.avisos_moviles a where a.llave = ll and a.racha is not null));
end $$;

-- Hasta cuándo merece la pena mandar un aviso atrasado
create function public.avisos_vigente(tipo text, creado timestamptz) returns boolean language sql stable set search_path = '' as $$
  select creado > now() - case when tipo = 'racha' then interval '2 hours' else interval '1 day' end $$;

-- propios: los móviles de los avisos que son para uno solo. moviles: los de quien manda, para lo de la lista
create or replace function public.avisos_tomar(ficha text, ya boolean) returns json language plpgsql security definer set search_path = '' as $$
declare r json; suyos uuid[];
begin
  if not exists (select 1 from public.avisos_ajustes a where a.ficha = avisos_tomar.ficha) then raise exception 'permiso'; end if;
  with t as (
    update public.avisos a set tomado = now() where a.enviado is null and (a.tomado is null or a.tomado < now() - interval '2 minutes')
      and public.avisos_vigente(a.tipo, a.creado) and (a.tipo in ('prueba', 'dia', 'racha')) = ya returning a.*)
  select coalesce(json_agg(json_build_object('id', t.id, 'tipo', t.tipo, 'movil', t.movil, 'texto', t.texto, 'nombre', p.nombre) order by t.id), '[]'), array_agg(t.movil) into r, suyos
    from t left join public.personas p on p.id = t.persona;
  return json_build_object('avisos', r,
    'esperan', (select coalesce(json_agg(p.nombre order by p.pedido desc), '[]') from public.personas p where p.estado = 'espera'),
    'propios', (select coalesce(json_agg(json_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]')
      from public.avisos_moviles d join public.moviles m on m.llave = d.llave join public.personas p on p.id = m.persona where d.id = any(suyos) and p.estado = 'dentro'),
    'moviles', (select coalesce(json_agg(json_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.avisos_destinos d));
end $$;

-- La racha: a las nueve de la noche si falta hoy y, si ayer se quedó en blanco, una vez más. Después ya no se insiste
create or replace function public.avisos_repasar() returns void language plpgsql security definer set search_path = '' as $$
declare hoy timestamp := now() at time zone 'Europe/Madrid';
begin
  delete from public.avisos a where a.creado < now() - interval '30 days';
  if extract(hour from hoy) between 10 and 21 then
    with d as (update public.avisos_moviles a set ultimo_dia = hoy::date where a.lista and a.dias ? hoy::date::text and a.ultimo_dia is distinct from hoy::date returning a.id, a.dias ->> hoy::date::text as texto)
    insert into public.avisos (tipo, movil, texto) select 'dia', d.id, d.texto from d;
  end if;
  if extract(hour from hoy) between 21 and 22 then
    with d as (update public.avisos_moviles a set racha_dia = hoy::date where a.racha_dia is distinct from hoy::date
        and (a.racha > 0 and a.racha_hasta = hoy::date - 1 or a.racha > 1 and a.racha_hasta = hoy::date - 2) returning a.id, a.racha || case when a.racha_hasta = hoy::date - 2 then ' ayer' else '' end as texto)
    insert into public.avisos (tipo, movil, texto) select 'racha', d.id, d.texto from d;
  end if;
  if exists (select 1 from public.avisos a where a.enviado is null and public.avisos_vigente(a.tipo, a.creado) and (a.tomado is null or a.tomado < now() - interval '2 minutes')
    and (a.movil is not null or exists (select 1 from public.avisos_destinos))) then perform public.avisos_llamar(); end if;
end $$;

revoke execute on function public.acceso_racha(text, text, jsonb, integer, date), public.avisos_movil_vale(jsonb), public.avisos_vigente(text, timestamptz) from public, anon, authenticated, service_role;
grant execute on function public.acceso_racha(text, text, jsonb, integer, date) to anon;
commit;
